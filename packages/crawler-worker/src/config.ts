export interface CrawlerSourceConfig {
  sourceId: string;
  platform: "xiaohongshu";
  keyword: string;
  careerSlug: string;
  limit: number;
}

export interface CrawlerAuthConfigInput {
  storageStatePath?: string | null;
  userDataDir?: string | null;
  headless?: boolean | null;
  browserChannel?: string | null;
  executablePath?: string | null;
}

export interface CrawlerAuthConfig {
  storageStatePath: string | null;
  userDataDir: string | null;
  headless: boolean;
  browserChannel: string | undefined;
  executablePath: string | undefined;
  usePersistentContext: boolean;
  hasAuth: boolean;
}

export interface CrawlerWorkerConfigInput {
  sources: CrawlerSourceConfig[];
  auth?: CrawlerAuthConfigInput;
  once?: boolean;
  intervalMs?: number | null;
}

export interface CrawlerWorkerConfig {
  sources: CrawlerSourceConfig[];
  auth: CrawlerAuthConfig;
  once: boolean;
  intervalMs: number | null;
}

function normalizeOptionalPath(value: string | null | undefined) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function resolveCrawlerAuthConfig(
  input: CrawlerAuthConfigInput,
): CrawlerAuthConfig {
  const storageStatePath = normalizeOptionalPath(input.storageStatePath);
  const userDataDir = normalizeOptionalPath(input.userDataDir);

  return {
    storageStatePath,
    userDataDir,
    headless: input.headless ?? true,
    browserChannel: normalizeOptionalPath(input.browserChannel) ?? undefined,
    executablePath: normalizeOptionalPath(input.executablePath) ?? undefined,
    usePersistentContext: Boolean(userDataDir),
    hasAuth: Boolean(storageStatePath || userDataDir),
  };
}

export function resolveCrawlerWorkerConfig(
  input: CrawlerWorkerConfigInput,
): CrawlerWorkerConfig {
  return {
    sources: input.sources,
    auth: resolveCrawlerAuthConfig(input.auth ?? {}),
    once: input.once ?? true,
    intervalMs: input.intervalMs ?? null,
  };
}
