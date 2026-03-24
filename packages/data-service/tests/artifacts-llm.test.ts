import { describe, expect, it } from "vitest";

import { buildReferenceArtifactsFromNormalizedWithAnalyzer } from "../src/artifacts";

describe("buildReferenceArtifactsFromNormalizedWithAnalyzer", () => {
  it("uses llm analyzer output for career detail insights when enabled", async () => {
    const result = await buildReferenceArtifactsFromNormalizedWithAnalyzer(
      {
        normalizedJobs: [
          {
            sourceRecordId: "boss:job-1",
            careerFamilyId: "frontend-engineer",
            canonicalTitle: "Frontend Engineer",
            company: "Example",
            locationNormalized: "Shanghai",
            salaryMin: 280000,
            salaryMax: 420000,
            postedAt: "2026-03-20T00:00:00.000Z",
            window: "30d",
            skills: ["react"],
            dedupeKey: "frontend-engineer|frontend engineer|example|shanghai|280000|420000|30d",
            sourceUrl: "https://example.com/job-1",
          },
        ],
        normalizedOpinions: [
          {
            sourceRecordId: "xiaohongshu:post-1",
            evidenceType: "post",
            careerFamilyId: "frontend-engineer",
            topics: ["frontend", "interview"],
            sentiment: "mixed",
            keySignals: ["interview bar is higher"],
            sampleEvidence: "interview bar is higher",
            engagementScore: 80,
            publishedAt: "2026-03-20T00:00:00.000Z",
            dedupeKey: "frontend-engineer|post-1|2026-03-20T00:00:00.000Z",
            sourceUrl: "https://example.com/post-1",
          },
        ],
      },
      {
        analyzerMode: "llm",
        llmAnalyzer: async () => ({
          marketSummary: "Frontend hiring is softening.",
          opinionSummary: "Discussion focuses on interview difficulty.",
          riskFlags: ["Transition urgency is elevated."],
          transitionHints: ["Full Stack Engineer is the nearest path."],
          confidenceExplanation: "Confidence is medium from mixed signals.",
        }),
      },
    );

    expect(result.careers.careers[0]?.agentInsights).toEqual({
      summaryWindow: "30d",
      marketSummary: "Frontend hiring is softening.",
      opinionSummary: "Discussion focuses on interview difficulty.",
      riskFlags: ["Transition urgency is elevated."],
      transitionHints: ["Full Stack Engineer is the nearest path."],
      confidenceExplanation: "Confidence is medium from mixed signals.",
    });
  });

  it("falls back to rule insights when the llm analyzer throws", async () => {
    const result = await buildReferenceArtifactsFromNormalizedWithAnalyzer(
      {
        normalizedJobs: [
          {
            sourceRecordId: "boss:job-1",
            careerFamilyId: "frontend-engineer",
            canonicalTitle: "Frontend Engineer",
            company: "Example",
            locationNormalized: "Shanghai",
            salaryMin: 280000,
            salaryMax: 420000,
            postedAt: "2026-03-20T00:00:00.000Z",
            window: "30d",
            skills: ["react"],
            dedupeKey: "frontend-engineer|frontend engineer|example|shanghai|280000|420000|30d",
            sourceUrl: "https://example.com/job-1",
          },
        ],
        normalizedOpinions: [
          {
            sourceRecordId: "xiaohongshu:post-1",
            evidenceType: "post",
            careerFamilyId: "frontend-engineer",
            topics: ["frontend", "interview"],
            sentiment: "mixed",
            keySignals: ["interview bar is higher"],
            sampleEvidence: "interview bar is higher",
            engagementScore: 80,
            publishedAt: "2026-03-20T00:00:00.000Z",
            dedupeKey: "frontend-engineer|post-1|2026-03-20T00:00:00.000Z",
            sourceUrl: "https://example.com/post-1",
          },
        ],
      },
      {
        analyzerMode: "llm",
        llmAnalyzer: async () => {
          throw new Error("provider unavailable");
        },
      },
    );

    expect(result.careers.careers[0]?.agentInsights).toEqual({
      summaryWindow: "30d",
      marketSummary: expect.stringContaining("softening market momentum"),
      opinionSummary: expect.stringContaining("insufficient evidence"),
      riskFlags: ["Low opinion evidence."],
      transitionHints: [],
      confidenceExplanation: expect.stringContaining("Confidence is"),
    });
  });
});
