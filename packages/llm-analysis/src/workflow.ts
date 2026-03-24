import type {
  AgentAnalysisInput,
  CareerAgentInsight,
} from "../../agent-analysis/src/insights.ts";

import { resolveLlmAnalyzerConfig, type LlmAnalyzerConfig } from "./config";
import type { LlmCareerInsight } from "./schema";

interface ResponsesParseResult {
  output_parsed: LlmCareerInsight | null;
}

interface ChatCompletionsParseResult {
  choices: Array<{
    message: {
      parsed: LlmCareerInsight | null;
    };
  }>;
}

interface ResponsesClient {
  responses: {
    parse: (request: unknown) => Promise<ResponsesParseResult>;
  };
}

interface OpenAIClient extends ResponsesClient {
  beta?: {
    chat?: {
      completions?: {
        parse: (request: unknown) => Promise<ChatCompletionsParseResult>;
      };
    };
  };
}

export interface LlmWorkflowDependencies {
  invokeStructured?: (payload: {
    systemPrompt: string;
    userPrompt: string;
    config: LlmAnalyzerConfig;
  }) => Promise<LlmCareerInsight>;
  createOpenAIClient?: (
    config: LlmAnalyzerConfig,
  ) => Promise<OpenAIClient> | OpenAIClient;
  createResponsesClient?: (
    config: LlmAnalyzerConfig,
  ) => Promise<ResponsesClient> | ResponsesClient;
}

function trimOpinionRecords(
  input: AgentAnalysisInput,
  config: LlmAnalyzerConfig,
): AgentAnalysisInput {
  return {
    ...input,
    opinionRecords: input.opinionRecords.slice(0, config.maxOpinionRecords),
  };
}

function buildSystemPrompt() {
  return [
    "You are a career trend analysis assistant.",
    "Return structured JSON only.",
    "Summaries must stay concise, evidence-based, and suitable for a public career trends dashboard.",
    "Do not invent hiring evidence beyond the provided market and opinion inputs.",
  ].join(" ");
}

function buildUserPrompt(input: AgentAnalysisInput) {
  return JSON.stringify(
    {
      marketSummary: input.marketSummary,
      adjacentCareerFamilies: input.adjacentCareerFamilies,
      opinionRecords: input.opinionRecords.map((record) => ({
        evidenceType: record.evidenceType,
        topics: record.topics,
        sentiment: record.sentiment,
        signals: record.signals,
        engagementScore: record.engagementScore,
        publishedAt: record.publishedAt,
        sourceUrl: record.sourceUrl,
      })),
    },
    null,
    2,
  );
}

function stripJsonSchemaKeyword<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripJsonSchemaKeyword(item)) as T;
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== "$schema")
        .map(([key, entryValue]) => [key, stripJsonSchemaKeyword(entryValue)]),
    ) as T;
  }

  return value;
}

async function defaultInvokeStructured(payload: {
  systemPrompt: string;
  userPrompt: string;
  config: LlmAnalyzerConfig;
}, dependencies: LlmWorkflowDependencies) {
  const [{ default: OpenAI }, { zodResponseFormat, zodTextFormat }, { z }] = await Promise.all([
    import("openai"),
    import("openai/helpers/zod"),
    import("zod"),
  ]);

  const schema = z.object({
    marketSummary: z.string(),
    opinionSummary: z.string(),
    riskFlags: z.array(z.string()),
    transitionHints: z.array(z.string()),
    confidenceExplanation: z.string(),
  });

  const client =
    (await dependencies.createOpenAIClient?.(payload.config)) ??
    (await dependencies.createResponsesClient?.(payload.config)) ??
    new OpenAI({
      apiKey: payload.config.apiKey ?? undefined,
      baseURL: payload.config.baseUrl ?? undefined,
    });

  if (payload.config.wireApi === "chat_completions") {
    const responseFormat = stripJsonSchemaKeyword(
      zodResponseFormat(schema, "career_insight"),
    );
    const response = await client.beta?.chat?.completions?.parse({
      model: payload.config.model,
      messages: [
        {
          role: "system",
          content: payload.systemPrompt,
        },
        {
          role: "user",
          content: payload.userPrompt,
        },
      ],
      response_format: responseFormat,
    });

    const parsed = response?.choices[0]?.message.parsed;

    if (!parsed) {
      throw new Error("Chat Completions API returned no parsed output.");
    }

    return parsed;
  }

  const response = await client.responses.parse({
    model: payload.config.model,
    instructions: payload.systemPrompt,
    input: payload.userPrompt,
    text: {
      format: zodTextFormat(schema, "career_insight"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("Responses API returned no parsed output.");
  }

  return response.output_parsed;
}

export async function buildCareerInsightsWithLlm(
  input: AgentAnalysisInput,
  dependencies: LlmWorkflowDependencies = {},
): Promise<CareerAgentInsight> {
  const config = resolveLlmAnalyzerConfig(process.env);
  const trimmedInput = trimOpinionRecords(input, config);
  const invokeStructured =
    dependencies.invokeStructured ??
    ((payload) => defaultInvokeStructured(payload, dependencies));

  return await invokeStructured({
    systemPrompt: buildSystemPrompt(),
    userPrompt: buildUserPrompt(trimmedInput),
    config,
  });
}
