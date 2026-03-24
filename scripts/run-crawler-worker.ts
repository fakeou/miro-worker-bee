import { readFile } from "node:fs/promises";

import {
  crawlXiaohongshuSource,
  resolveCrawlerWorkerConfig,
  startCrawlerWorker,
  type CrawlerSourceConfig,
  type CrawlerWorkerConfigInput,
} from "../packages/crawler-worker/src/index.ts";
import { loadLocalEnvFiles } from "../packages/data-service/src/env.ts";

loadLocalEnvFiles();

function readArg(name: string) {
  const index = process.argv.indexOf(name);

  if (index === -1) {
    return null;
  }

  return process.argv[index + 1] ?? null;
}

function hasFlag(name: string) {
  return process.argv.includes(name);
}

function readIntervalMs() {
  const intervalMinutes =
    readArg("--interval-minutes") ?? process.env.CRAWLER_INTERVAL_MINUTES ?? null;

  if (!intervalMinutes) {
    return null;
  }

  const parsed = Number(intervalMinutes);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error("CRAWLER_INTERVAL_MINUTES / --interval-minutes must be positive.");
  }

  return parsed * 60 * 1000;
}

function buildSingleSourceFromEnv(): CrawlerSourceConfig[] {
  const keyword = process.env.XHS_KEYWORD?.trim();
  const careerSlug = process.env.XHS_CAREER_SLUG?.trim();

  if (!keyword || !careerSlug) {
    return [];
  }

  const limit = Number(process.env.XHS_LIMIT ?? "5");

  return [
    {
      sourceId: `xhs-${careerSlug}`,
      platform: "xiaohongshu",
      keyword,
      careerSlug,
      limit: Number.isFinite(limit) && limit > 0 ? limit : 5,
    },
  ];
}

async function loadConfigInput(): Promise<CrawlerWorkerConfigInput> {
  const configPath = readArg("--config") ?? process.env.CRAWLER_CONFIG_PATH ?? null;

  if (configPath) {
    const content = await readFile(configPath, "utf8");
    return JSON.parse(content) as CrawlerWorkerConfigInput;
  }

  const sources = buildSingleSourceFromEnv();

  if (sources.length === 0) {
    throw new Error(
      "Missing crawler sources. Provide --config <path> or set XHS_KEYWORD and XHS_CAREER_SLUG.",
    );
  }

  return {
    sources,
    auth: {
      storageStatePath: process.env.XHS_STORAGE_STATE_PATH ?? null,
      userDataDir: process.env.XHS_USER_DATA_DIR ?? null,
      headless: hasFlag("--headed") ? false : process.env.XHS_HEADLESS !== "0",
      browserChannel: process.env.XHS_BROWSER_CHANNEL ?? null,
      executablePath: process.env.XHS_EXECUTABLE_PATH ?? null,
    },
    once: !readIntervalMs(),
    intervalMs: readIntervalMs(),
  };
}

async function main() {
  const config = resolveCrawlerWorkerConfig(await loadConfigInput());
  const worker = startCrawlerWorker(config, {
    crawlXiaohongshuSource,
  });

  const printSummary = (label: string, summary: Awaited<ReturnType<typeof worker.run>>) => {
    console.log(`[crawler-worker] ${label}`);
    console.log(JSON.stringify(summary, null, 2));
  };

  const initial = await worker.run();
  printSummary("initial run complete", initial);

  if (config.once) {
    await worker.close();
    return;
  }

  console.log(
    `[crawler-worker] schedule enabled, intervalMs=${config.intervalMs ?? 0}`,
  );

  const shutdown = async () => {
    await worker.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
