import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { generateReferenceArtifacts } from "../src/artifacts";
import { createDataStore } from "../src/store";

const tempDirectories: string[] = [];

async function createTempDbPath() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "career-trends-db-"));
  tempDirectories.push(directory);
  return path.join(directory, "career-trends.sqlite");
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe("data service store", () => {
  it("persists normalized records and generated artifacts into sqlite", async () => {
    const dbPath = await createTempDbPath();
    const store = createDataStore(dbPath);

    try {
      const artifacts = await generateReferenceArtifacts();

      store.saveSnapshot(artifacts);

      const status = store.getDatasetStatus();
      const careers = store.getArtifact("careers");
      const homepage = store.getArtifact("homepage.30d");

      expect(status.hasData).toBe(true);
      expect(status.latestSuccessfulSyncAt).toBeTruthy();
      expect(careers?.payload.careers.length).toBeGreaterThan(0);
      expect(homepage?.payload.cards.length).toBeGreaterThan(0);
    } finally {
      store.close();
    }
  });

  it("preserves raw source records and normalization cache across store reopen", async () => {
    const dbPath = await createTempDbPath();
    const capturedAt = "2026-03-24T00:00:00.000Z";
    const store = createDataStore(dbPath);

    try {
      store.upsertRawJobSourceRecords([
        {
          sourceRecordId: "boss:job-1",
          source: "boss",
          contentHash: "job-hash-1",
          rawJson: JSON.stringify({ id: "job-1" }),
          lastSeenAt: capturedAt,
        },
      ]);
      store.upsertJobNormalizationCache([
        {
          sourceRecordId: "boss:job-1",
          contentHash: "job-hash-1",
          normalizedJson: JSON.stringify([{ dedupeKey: "job-1|30d" }]),
          updatedAt: capturedAt,
        },
      ]);
    } finally {
      store.close();
    }

    const reopenedStore = createDataStore(dbPath);

    try {
      expect(reopenedStore.getRawJobSourceRecord("boss:job-1")).toEqual(
        expect.objectContaining({
          sourceRecordId: "boss:job-1",
          contentHash: "job-hash-1",
          lastSeenAt: capturedAt,
        }),
      );
      expect(reopenedStore.getJobNormalizationCache("boss:job-1")).toEqual(
        expect.objectContaining({
          sourceRecordId: "boss:job-1",
          contentHash: "job-hash-1",
          normalizedJson: JSON.stringify([{ dedupeKey: "job-1|30d" }]),
        }),
      );
    } finally {
      reopenedStore.close();
    }
  });
});
