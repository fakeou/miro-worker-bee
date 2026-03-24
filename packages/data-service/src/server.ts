import http from "node:http";

import { createDataStore, type ArtifactName } from "./store";
import { buildIncrementalSyncResult } from "./pipeline";
import type { IncrementalSyncStats } from "./types";

export interface DataServiceStatus {
  phase: "initializing" | "ready" | "refreshing" | "error";
  hasData: boolean;
  latestSuccessfulSyncAt: string | null;
  latestAttemptedSyncAt: string | null;
  latestErrorMessage: string | null;
  latestSyncStats: IncrementalSyncStats | null;
}

export interface StartDataServiceOptions {
  dbPath: string;
  port: number;
  refreshIntervalMs?: number;
}

const DEFAULT_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

function writeJson(
  response: http.ServerResponse,
  statusCode: number,
  payload: unknown,
) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

export async function startDataService(options: StartDataServiceOptions) {
  const store = createDataStore(options.dbPath);
  const refreshIntervalMs =
    options.refreshIntervalMs ?? DEFAULT_REFRESH_INTERVAL_MS;

  let phase: DataServiceStatus["phase"] = store.getDatasetStatus().hasData
    ? "ready"
    : "initializing";
  let activeSync: Promise<void> | null = null;

  const refresh = async (reason: "startup" | "scheduled") => {
    if (activeSync) {
      return activeSync;
    }

    const currentStatus = store.getDatasetStatus();
    phase = currentStatus.hasData ? "refreshing" : "initializing";

    activeSync = (async () => {
      try {
        const result = await buildIncrementalSyncResult(store);
        store.saveIncrementalSyncResult(result);
        phase = "ready";
      } catch (error) {
        phase = currentStatus.hasData ? "ready" : "error";
        if (reason === "startup") {
          console.error("Initial data sync failed:", error);
        } else {
          console.error("Scheduled data sync failed:", error);
        }
      } finally {
        activeSync = null;
      }
    })();

    return activeSync;
  };

  const server = http.createServer((request, response) => {
    if (!request.url) {
      writeJson(response, 400, { error: "Missing request URL" });
      return;
    }

    const url = new URL(request.url, `http://127.0.0.1:${options.port}`);

    if (request.method !== "GET") {
      writeJson(response, 405, { error: "Method not allowed" });
      return;
    }

    if (url.pathname === "/api/status") {
      const datasetStatus = store.getDatasetStatus();
      writeJson(response, 200, {
        phase,
        ...datasetStatus,
      } satisfies DataServiceStatus);
      return;
    }

    const artifactNameByPath = new Map<string, ArtifactName>([
      ["/api/homepage/7d", "homepage.7d"],
      ["/api/homepage/30d", "homepage.30d"],
      ["/api/homepage/90d", "homepage.90d"],
      ["/api/careers", "careers"],
      ["/api/methodology", "methodology"],
    ]);
    const artifactName = artifactNameByPath.get(url.pathname);

    if (!artifactName) {
      writeJson(response, 404, { error: "Not found" });
      return;
    }

    const artifact = store.getArtifact(artifactName);

    if (!artifact) {
      const status = store.getDatasetStatus();
      writeJson(response, 503, {
        error: "Dataset is still initializing",
        phase,
        ...status,
      });
      return;
    }

    writeJson(response, 200, artifact.payload);
  });

  server.listen(options.port);

  const interval = setInterval(() => {
    void refresh("scheduled");
  }, refreshIntervalMs);

  interval.unref();
  void refresh("startup");

  return {
    server,
    async close() {
      clearInterval(interval);
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      store.close();
    },
  };
}
