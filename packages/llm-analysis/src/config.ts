export interface LlmAnalyzerConfig {
  enabled: boolean;
  mode: "rule" | "llm";
  apiKey: string | null;
  model: string;
  baseUrl: string | null;
  wireApi: "responses" | "chat_completions";
  maxOpinionRecords: number;
}

type EnvInput = Record<string, string | undefined>;

function readPositiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.floor(parsed);
}

function normalizeOptional(value: string | undefined) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function resolveLlmAnalyzerConfig(env: EnvInput): LlmAnalyzerConfig {
  const mode = env.CAREER_TRENDS_ANALYZER_MODE === "llm" ? "llm" : "rule";
  const apiKey = normalizeOptional(env.OPENAI_API_KEY);
  const wireApi =
    env.OPENAI_WIRE_API === "chat_completions"
      ? "chat_completions"
      : "responses";

  return {
    enabled: mode === "llm" && Boolean(apiKey),
    mode,
    apiKey,
    model: normalizeOptional(env.OPENAI_MODEL) ?? "gpt-4.1-mini",
    baseUrl: normalizeOptional(env.OPENAI_BASE_URL),
    wireApi,
    maxOpinionRecords: readPositiveInteger(
      env.LLM_ANALYZER_MAX_OPINION_RECORDS,
      8,
    ),
  };
}
