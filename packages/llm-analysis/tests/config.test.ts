import { describe, expect, it } from "vitest";

import { resolveLlmAnalyzerConfig } from "../src/config";

describe("llm analyzer config", () => {
  it("resolves disabled config when api key is missing", () => {
    const result = resolveLlmAnalyzerConfig({});

    expect(result).toEqual({
      enabled: false,
      mode: "rule",
      apiKey: null,
      model: "gpt-4.1-mini",
      baseUrl: null,
      wireApi: "responses",
      maxOpinionRecords: 8,
    });
  });

  it("resolves enabled llm mode when env is present", () => {
    const result = resolveLlmAnalyzerConfig({
      CAREER_TRENDS_ANALYZER_MODE: "llm",
      OPENAI_API_KEY: "test-key",
      OPENAI_MODEL: "gpt-5.4-mini",
      OPENAI_BASE_URL: "https://example.com/v1",
      OPENAI_WIRE_API: "chat_completions",
      LLM_ANALYZER_MAX_OPINION_RECORDS: "5",
    });

    expect(result).toEqual({
      enabled: true,
      mode: "llm",
      apiKey: "test-key",
      model: "gpt-5.4-mini",
      baseUrl: "https://example.com/v1",
      wireApi: "chat_completions",
      maxOpinionRecords: 5,
    });
  });
});
