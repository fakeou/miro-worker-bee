import type { CrawlerSourceConfig, CrawlerWorkerConfig } from "./config";

export interface CrawlerRunSuccess {
  sourceId: string;
  status: "success";
  fetchedCount: number;
  commentFetchedCount?: number;
  outputPath: string;
  commentOutputPath?: string;
}

export interface CrawlerRunSkipped {
  sourceId: string;
  status: "skipped";
  reason: "auth_missing";
}

export interface CrawlerRunFailure {
  sourceId: string;
  status: "error";
  message: string;
}

export type CrawlerRunResult =
  | CrawlerRunSuccess
  | CrawlerRunSkipped
  | CrawlerRunFailure;

export interface CrawlerWorkerRunSummary {
  startedAt: string;
  finishedAt: string;
  runs: CrawlerRunResult[];
}

export interface CrawlerWorkerDependencies {
  crawlXiaohongshuSource: (
    source: CrawlerSourceConfig,
    config: CrawlerWorkerConfig,
  ) => Promise<CrawlerRunSuccess>;
}

export async function runCrawlerWorkerOnce(
  config: CrawlerWorkerConfig,
  dependencies: CrawlerWorkerDependencies,
): Promise<CrawlerWorkerRunSummary> {
  const startedAt = new Date().toISOString();
  const runs: CrawlerRunResult[] = [];

  for (const source of config.sources) {
    if (source.platform === "xiaohongshu" && !config.auth.hasAuth) {
      runs.push({
        sourceId: source.sourceId,
        status: "skipped",
        reason: "auth_missing",
      });
      continue;
    }

    try {
      runs.push(await dependencies.crawlXiaohongshuSource(source, config));
    } catch (error) {
      runs.push({
        sourceId: source.sourceId,
        status: "error",
        message: error instanceof Error ? error.message : "Unknown crawl failure",
      });
    }
  }

  return {
    startedAt,
    finishedAt: new Date().toISOString(),
    runs,
  };
}

export function startCrawlerWorker(
  config: CrawlerWorkerConfig,
  dependencies: CrawlerWorkerDependencies,
) {
  let activeRun: Promise<CrawlerWorkerRunSummary> | null = null;
  const run = async () => {
    if (activeRun) {
      return activeRun;
    }

    activeRun = runCrawlerWorkerOnce(config, dependencies).finally(() => {
      activeRun = null;
    });

    return await activeRun;
  };

  const interval =
    config.once || !config.intervalMs
      ? null
      : setInterval(() => {
          void run();
        }, config.intervalMs);

  interval?.unref();

  return {
    run,
    async close() {
      if (interval) {
        clearInterval(interval);
      }

      if (activeRun) {
        await activeRun;
      }
    },
  };
}
