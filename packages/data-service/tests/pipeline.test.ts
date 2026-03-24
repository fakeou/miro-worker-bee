import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import type {
  ImportedBossJobRecord,
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
} from "../../ingestion/src/index.ts";
import { buildIncrementalSyncResult } from "../src/pipeline";
import { createDataStore } from "../src/store";

const tempDirectories: string[] = [];

async function createTempDbPath() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "career-trends-pipeline-"));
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

const bossJob: ImportedBossJobRecord = {
  source: "boss",
  sourceJobId: "job-1",
  title: "Frontend Engineer",
  company: "Example",
  city: "Shanghai",
  salaryText: "20k-30k·14薪",
  postedAt: "2026-03-20T08:00:00.000Z",
  description: "React performance and web platform work.",
  sourceUrl: "https://www.zhipin.com/job_detail/job-1",
};

const xiaohongshuPost: ImportedXiaohongshuPostRecord = {
  source: "xiaohongshu",
  sourcePostId: "post-1",
  title: "前端没了，大家如何面对？",
  content: "很多人在讨论转型、面试变难和岗位要求更高。",
  publishedAt: "2026-03-15T00:00:00.000Z",
  engagement: {
    likes: 18,
    comments: 4,
    saves: 2,
  },
  sourceUrl: "https://www.xiaohongshu.com/explore/post-1",
};

const xiaohongshuComment: ImportedXiaohongshuCommentRecord = {
  source: "xiaohongshu-comment",
  sourceCommentId: "comment-1",
  sourcePostId: "post-1",
  postTitle: "前端没了，大家如何面对？",
  content: "评论区很多人都在说前端变难了，准备转型。",
  publishedAt: "2026-03-16T00:00:00.000Z",
  engagement: {
    likes: 8,
    replies: 2,
  },
  sourceUrl: "https://www.xiaohongshu.com/explore/post-1#comment-1",
};

describe("incremental sync pipeline", () => {
  it("reuses normalization cache for unchanged source records and only reparses changed inputs", async () => {
    const dbPath = await createTempDbPath();
    const store = createDataStore(dbPath);

    try {
      const first = await buildIncrementalSyncResult(store, {
        importedBossRecords: [bossJob],
        importedOpinionRecords: [xiaohongshuPost],
        importedCommentRecords: [xiaohongshuComment],
      });

      expect(first.stats).toEqual(
        expect.objectContaining({
          jobSourceCount: 1,
          opinionSourceCount: 1,
          commentSourceCount: 1,
          jobCacheHits: 0,
          jobCacheMisses: 1,
          opinionCacheHits: 0,
          opinionCacheMisses: 1,
          commentCacheHits: 0,
          commentCacheMisses: 1,
        }),
      );

      store.saveIncrementalSyncResult(first);

      const second = await buildIncrementalSyncResult(store, {
        importedBossRecords: [bossJob],
        importedOpinionRecords: [xiaohongshuPost],
        importedCommentRecords: [xiaohongshuComment],
      });

      expect(second.stats).toEqual(
        expect.objectContaining({
          jobCacheHits: 1,
          jobCacheMisses: 0,
          opinionCacheHits: 1,
          opinionCacheMisses: 0,
          commentCacheHits: 1,
          commentCacheMisses: 0,
        }),
      );

      const changedComment: ImportedXiaohongshuCommentRecord = {
        ...xiaohongshuComment,
        content: "评论区很多人都在说前端变难了、岗位变少了，准备转型。",
      };

      const third = await buildIncrementalSyncResult(store, {
        importedBossRecords: [bossJob],
        importedOpinionRecords: [xiaohongshuPost],
        importedCommentRecords: [changedComment],
      });

      expect(third.stats).toEqual(
        expect.objectContaining({
          jobCacheHits: 1,
          jobCacheMisses: 0,
          opinionCacheHits: 1,
          opinionCacheMisses: 0,
          commentCacheHits: 0,
          commentCacheMisses: 1,
        }),
      );
    } finally {
      store.close();
    }
  });

  it("upgrades legacy opinion cache entries that predate evidenceType", async () => {
    const dbPath = await createTempDbPath();
    const store = createDataStore(dbPath);
    const capturedAt = "2026-03-24T00:00:00.000Z";

    try {
      store.upsertOpinionNormalizationCache([
        {
          sourceRecordId: "xiaohongshu:post-1",
          contentHash:
            "eba7cf7abf242bd934cac61ebd27691b5f793db31e96c71c46596e50c80669e9",
          normalizedJson: JSON.stringify([
            {
              sourceRecordId: "xiaohongshu:post-1",
              careerFamilyId: "frontend-engineer",
              topics: ["frontend", "transition"],
              sentiment: "cautious",
              keySignals: ["前端没了，大家如何面对"],
              sampleEvidence: "前端没了，大家如何面对",
              engagementScore: 32,
              publishedAt: "2026-03-15T00:00:00.000Z",
              dedupeKey: "frontend-engineer|post-1|2026-03-15T00:00:00.000Z",
              sourceUrl: "https://www.xiaohongshu.com/explore/post-1",
            },
          ]),
          updatedAt: capturedAt,
        },
      ]);

      const result = await buildIncrementalSyncResult(store, {
        importedBossRecords: [bossJob],
        importedOpinionRecords: [xiaohongshuPost],
        importedCommentRecords: [],
      });

      expect(result.stats).toEqual(
        expect.objectContaining({
          opinionCacheHits: 0,
          opinionCacheMisses: 1,
        }),
      );
      expect(result.normalizedOpinions).toEqual([
        expect.objectContaining({
          sourceRecordId: "xiaohongshu:post-1",
          evidenceType: "post",
        }),
      ]);
      expect(() => store.saveIncrementalSyncResult(result)).not.toThrow();
    } finally {
      store.close();
    }
  });
});
