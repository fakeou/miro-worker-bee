import { afterEach, describe, expect, it } from "vitest";

import { buildCareerInsightsWithLlm } from "../src/workflow";

afterEach(() => {
  delete process.env.CAREER_TRENDS_ANALYZER_MODE;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  delete process.env.OPENAI_BASE_URL;
  delete process.env.OPENAI_WIRE_API;
});

describe("buildCareerInsightsWithLlm", () => {
  it("maps structured output into the existing CareerAgentInsight shape", async () => {
    const result = await buildCareerInsightsWithLlm(
      {
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -6.2,
          trendChangePct: -6.2,
          dedupedJobCount: 4,
          salaryChangePct: null,
          sampleSize: 4,
          confidence: "medium",
        },
        opinionRecords: [
          {
            careerFamilyId: "product-manager",
            evidenceType: "post",
            topics: ["product", "execution"],
            sentiment: "mixed",
            signals: ["higher bar"],
            engagementScore: 61,
            publishedAt: "2026-03-20T00:00:00.000Z",
            dedupeKey: "post-1",
            sourceUrl: "https://example.com/post-1",
          },
        ],
        adjacentCareerFamilies: [
          {
            careerFamilyId: "product-operations",
            careerFamilyName: "Product Operations",
          },
        ],
      },
      {
        invokeStructured: async () => ({
          marketSummary: "Product Manager hiring is softer this month.",
          opinionSummary: "Discussion centers on execution pressure and smaller teams.",
          riskFlags: ["Transition urgency is rising."],
          transitionHints: ["Product Operations is a practical adjacent path."],
          confidenceExplanation: "Confidence is medium because evidence is mixed.",
        }),
      },
    );

    expect(result).toEqual({
      marketSummary: "Product Manager hiring is softer this month.",
      opinionSummary:
        "Discussion centers on execution pressure and smaller teams.",
      riskFlags: ["Transition urgency is rising."],
      transitionHints: ["Product Operations is a practical adjacent path."],
      confidenceExplanation: "Confidence is medium because evidence is mixed.",
    });
  });

  it("uses the responses api style in the default implementation", async () => {
    process.env.CAREER_TRENDS_ANALYZER_MODE = "llm";
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_MODEL = "gpt-5.4";
    process.env.OPENAI_BASE_URL = "http://example.test/openai";
    process.env.OPENAI_WIRE_API = "responses";

    let capturedRequest: unknown;

    const result = await buildCareerInsightsWithLlm(
      {
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -6.2,
          trendChangePct: -6.2,
          dedupedJobCount: 4,
          salaryChangePct: null,
          sampleSize: 4,
          confidence: "medium",
        },
        opinionRecords: [
          {
            careerFamilyId: "product-manager",
            evidenceType: "post",
            topics: ["product", "execution"],
            sentiment: "mixed",
            signals: ["higher bar"],
            engagementScore: 61,
            publishedAt: "2026-03-20T00:00:00.000Z",
            dedupeKey: "post-1",
            sourceUrl: "https://example.com/post-1",
          },
        ],
        adjacentCareerFamilies: [
          {
            careerFamilyId: "product-operations",
            careerFamilyName: "Product Operations",
          },
        ],
      },
      {
        createResponsesClient: () => ({
          responses: {
            parse: async (request: unknown) => {
              capturedRequest = request;

              return {
                output_parsed: {
                  marketSummary: "Product Manager hiring is softer this month.",
                  opinionSummary:
                    "Discussion centers on execution pressure and smaller teams.",
                  riskFlags: ["Transition urgency is rising."],
                  transitionHints: [
                    "Product Operations is a practical adjacent path.",
                  ],
                  confidenceExplanation:
                    "Confidence is medium because evidence is mixed.",
                },
              };
            },
          },
        }),
      },
    );

    expect(capturedRequest).toMatchObject({
      model: "gpt-5.4",
      instructions: expect.stringContaining(
        "You are a career trend analysis assistant.",
      ),
      input: expect.stringContaining('"careerFamilyName": "Product Manager"'),
      text: {
        format: {
          type: "json_schema",
        },
      },
    });
    expect(result).toEqual({
      marketSummary: "Product Manager hiring is softer this month.",
      opinionSummary:
        "Discussion centers on execution pressure and smaller teams.",
      riskFlags: ["Transition urgency is rising."],
      transitionHints: ["Product Operations is a practical adjacent path."],
      confidenceExplanation: "Confidence is medium because evidence is mixed.",
    });
  });

  it("uses the chat completions api style when configured", async () => {
    process.env.CAREER_TRENDS_ANALYZER_MODE = "llm";
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_MODEL = "moonshot-v1-8k";
    process.env.OPENAI_BASE_URL = "https://kimi.example.com/v1";
    process.env.OPENAI_WIRE_API = "chat_completions";

    let capturedRequest: unknown;

    const result = await buildCareerInsightsWithLlm(
      {
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -6.2,
          trendChangePct: -6.2,
          dedupedJobCount: 4,
          salaryChangePct: null,
          sampleSize: 4,
          confidence: "medium",
        },
        opinionRecords: [
          {
            careerFamilyId: "product-manager",
            evidenceType: "post",
            topics: ["product", "execution"],
            sentiment: "mixed",
            signals: ["higher bar"],
            engagementScore: 61,
            publishedAt: "2026-03-20T00:00:00.000Z",
            dedupeKey: "post-1",
            sourceUrl: "https://example.com/post-1",
          },
        ],
        adjacentCareerFamilies: [
          {
            careerFamilyId: "product-operations",
            careerFamilyName: "Product Operations",
          },
        ],
      },
      {
        createOpenAIClient: () => ({
          beta: {
            chat: {
              completions: {
                parse: async (request: unknown) => {
                  capturedRequest = request;

                  return {
                    choices: [
                      {
                        message: {
                          parsed: {
                            marketSummary:
                              "Product Manager hiring is softer this month.",
                            opinionSummary:
                              "Discussion centers on execution pressure and smaller teams.",
                            riskFlags: ["Transition urgency is rising."],
                            transitionHints: [
                              "Product Operations is a practical adjacent path.",
                            ],
                            confidenceExplanation:
                              "Confidence is medium because evidence is mixed.",
                          },
                        },
                      },
                    ],
                  };
                },
              },
            },
          },
        }),
      },
    );

    expect(capturedRequest).toMatchObject({
      model: "moonshot-v1-8k",
      messages: [
        {
          role: "system",
          content: expect.stringContaining(
            "You are a career trend analysis assistant.",
          ),
        },
        {
          role: "user",
          content: expect.stringContaining('"careerFamilyName": "Product Manager"'),
        },
      ],
      response_format: {
        type: "json_schema",
      },
    });
    expect(
      (capturedRequest as {
        response_format?: {
          json_schema?: {
            schema?: Record<string, unknown>;
          };
        };
      }).response_format?.json_schema?.schema,
    ).not.toHaveProperty("$schema");
    expect(result).toEqual({
      marketSummary: "Product Manager hiring is softer this month.",
      opinionSummary:
        "Discussion centers on execution pressure and smaller teams.",
      riskFlags: ["Transition urgency is rising."],
      transitionHints: ["Product Operations is a practical adjacent path."],
      confidenceExplanation: "Confidence is medium because evidence is mixed.",
    });
  });
});
