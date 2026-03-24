import {
  crawlXiaohongshuSource,
  resolveCrawlerWorkerConfig,
} from "../packages/crawler-worker/src/index.ts";
import { loadLocalEnvFiles } from "../packages/data-service/src/env.ts";

loadLocalEnvFiles();

interface CliOptions {
  keyword: string;
  careerSlug: string;
  limit: number;
  storageStatePath: string | null;
  userDataDir: string | null;
  headless: boolean;
  browserChannel: string | null;
  executablePath: string | null;
}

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

function parseCliOptions(): CliOptions {
  const keyword = readArg("--keyword");
  const careerSlug = readArg("--career-slug");

  if (!keyword) {
    throw new Error("Missing required --keyword argument.");
  }

  if (!careerSlug) {
    throw new Error("Missing required --career-slug argument.");
  }

  const storageStatePath =
    readArg("--storage-state") ?? process.env.XHS_STORAGE_STATE_PATH ?? null;
  const userDataDir =
    readArg("--user-data-dir") ?? process.env.XHS_USER_DATA_DIR ?? null;

  if (!storageStatePath && !userDataDir) {
    throw new Error(
      "Missing auth state. Pass --storage-state <path>, --user-data-dir <path>, or set XHS_STORAGE_STATE_PATH / XHS_USER_DATA_DIR.",
    );
  }

  const limit = Number(readArg("--limit") ?? "5");

  if (!Number.isFinite(limit) || limit <= 0) {
    throw new Error("--limit must be a positive number.");
  }

  return {
    keyword,
    careerSlug,
    limit,
    storageStatePath,
    userDataDir,
    headless: hasFlag("--headed") ? false : process.env.XHS_HEADLESS !== "0",
    browserChannel:
      readArg("--browser-channel") ?? process.env.XHS_BROWSER_CHANNEL ?? null,
    executablePath:
      readArg("--executable-path") ?? process.env.XHS_EXECUTABLE_PATH ?? null,
  };
}

async function main() {
  const options = parseCliOptions();
  const config = resolveCrawlerWorkerConfig({
    auth: {
      storageStatePath: options.storageStatePath,
      userDataDir: options.userDataDir,
      headless: options.headless,
      browserChannel: options.browserChannel,
      executablePath: options.executablePath,
    },
    sources: [
      {
        sourceId: `xhs-${options.careerSlug}`,
        platform: "xiaohongshu",
        keyword: options.keyword,
        careerSlug: options.careerSlug,
        limit: options.limit,
      },
    ],
  });

  const result = await crawlXiaohongshuSource(config.sources[0], config);

  console.log(
    `Captured ${result.fetchedCount} new Xiaohongshu posts for "${options.keyword}" -> ${result.outputPath}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
