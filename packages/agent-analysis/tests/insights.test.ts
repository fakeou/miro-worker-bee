import { describe, expect, it } from "vitest";

import {
  buildCareerInsights,
  type AgentAnalysisInput,
  type NormalizedOpinionRecord,
} from "../src/insights";

function makeOpinion(
  overrides: Partial<NormalizedOpinionRecord> = {},
): NormalizedOpinionRecord {
  return {
    careerFamilyId: "product-manager",
    evidenceType: "post",
    topics: ["roadmapping", "stakeholder management"],
    sentiment: "positive",
    signals: ["clear ownership", "shipping velocity"],
    engagementScore: 72,
    publishedAt: "2026-03-20T08:00:00.000Z",
    dedupeKey: "opinion-1",
    sourceUrl: "https://example.com/opinion-1",
    ...overrides,
  };
}

function makeInput(overrides: Partial<AgentAnalysisInput> = {}): AgentAnalysisInput {
  return {
    marketSummary: {
      careerFamilyId: "product-manager",
      careerFamilyName: "Product Manager",
      trendIndex: 18.4,
      trendChangePct: 18.4,
      dedupedJobCount: 42,
      salaryChangePct: 3.2,
      sampleSize: 6,
      confidence: "high",
    },
    opinionRecords: [
      makeOpinion(),
      makeOpinion({
        dedupeKey: "opinion-2",
        sourceUrl: "https://example.com/opinion-2",
        topics: ["roadmapping", "execution"],
        signals: ["clear ownership", "cross-functional leadership"],
        engagementScore: 65,
      }),
      makeOpinion({
        dedupeKey: "opinion-3",
        sourceUrl: "https://example.com/opinion-3",
        sentiment: "mixed",
        topics: ["stakeholder management", "execution"],
        signals: ["cross-functional leadership", "shipping velocity"],
        engagementScore: 58,
      }),
    ],
    adjacentCareerFamilies: [
      {
        careerFamilyId: "product-operations",
        careerFamilyName: "Product Operations",
      },
      {
        careerFamilyId: "project-manager",
        careerFamilyName: "Project Manager",
      },
    ],
    ...overrides,
  };
}

describe("buildCareerInsights", () => {
  it("builds a deterministic high-signal summary with transition hints", () => {
    const result = buildCareerInsights(makeInput());

    expect(result).toEqual({
      marketSummary:
        "Product Manager shows improving market momentum with 42 deduplicated jobs, a +18.4% trend shift, and available salary movement at +3.2%.",
      opinionSummary:
        "Discussion is mostly positive around roadmapping, stakeholder management, and execution, with repeated signals around clear ownership, cross-functional leadership, and shipping velocity.",
      riskFlags: [],
      transitionHints: [
        "Product Operations looks adjacent because nearby planning and coordination work can carry over from the current market context.",
        "Project Manager looks adjacent because nearby planning and coordination work can carry over from the current market context.",
      ],
      confidenceExplanation:
        "Confidence is high because market evidence is high-confidence with 6 samples and opinion evidence includes 3 normalized records.",
    });
  });

  it("downgrades wording when evidence is thin and leaves transition hints empty", () => {
    const result = buildCareerInsights(
      makeInput({
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: 0,
          trendChangePct: 0,
          dedupedJobCount: 1,
          salaryChangePct: null,
          sampleSize: 1,
          confidence: "low",
        },
        opinionRecords: [
          makeOpinion({
            sentiment: "mixed",
            engagementScore: 11,
            topics: ["hiring noise"],
            signals: ["unclear direction"],
          }),
        ],
        adjacentCareerFamilies: [],
      }),
    );

    expect(result).toEqual({
      marketSummary:
        "Evidence is limited for Product Manager right now: 1 deduplicated job, a flat trend signal, and no salary movement available.",
      opinionSummary:
        "There is insufficient evidence to make a strong claim from opinion activity for Product Manager right now.",
      riskFlags: ["Low market sample size.", "Low opinion evidence."],
      transitionHints: [],
      confidenceExplanation:
        "Confidence is limited because market evidence is low-confidence with 1 sample and opinion evidence includes only 1 normalized record.",
    });
  });

  it("flags divergence when opinion heat stays elevated while the market is weak", () => {
    const result = buildCareerInsights(
      makeInput({
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -14.5,
          trendChangePct: -14.5,
          dedupedJobCount: 3,
          salaryChangePct: null,
          sampleSize: 2,
          confidence: "low",
        },
        opinionRecords: [
          makeOpinion({
            sentiment: "positive",
            engagementScore: 90,
            topics: ["ai workflows", "career switching"],
            signals: ["strong curiosity", "high peer interest"],
          }),
          makeOpinion({
            dedupeKey: "opinion-2",
            sourceUrl: "https://example.com/opinion-2",
            sentiment: "positive",
            engagementScore: 86,
            topics: ["ai workflows", "upskilling"],
            signals: ["strong curiosity", "portfolio building"],
          }),
          makeOpinion({
            dedupeKey: "opinion-3",
            sourceUrl: "https://example.com/opinion-3",
            sentiment: "mixed",
            engagementScore: 82,
            topics: ["career switching", "upskilling"],
            signals: ["portfolio building", "high peer interest"],
          }),
        ],
      }),
    );

    expect(result.riskFlags).toEqual([
      "Low market sample size.",
      "Salary data is missing for the current market window.",
      "Opinion activity is elevated while market momentum is weak.",
    ]);
    expect(result.opinionSummary).toContain("Discussion is mostly positive");
    expect(result.marketSummary).toContain("Evidence is limited");
  });

  it("does not describe negative high-confidence movement as improving momentum", () => {
    const result = buildCareerInsights(
      makeInput({
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -8.2,
          trendChangePct: -8.2,
          dedupedJobCount: 5,
          salaryChangePct: 1.1,
          sampleSize: 5,
          confidence: "high",
        },
      }),
    );

    expect(result.marketSummary).toContain("softening market momentum");
    expect(result.marketSummary).not.toContain("improving market momentum");
  });

  it("raises transition urgency when comments skew cautious even if post discussion stays mixed", () => {
    const result = buildCareerInsights(
      makeInput({
        marketSummary: {
          careerFamilyId: "product-manager",
          careerFamilyName: "Product Manager",
          trendIndex: -6.4,
          trendChangePct: -6.4,
          dedupedJobCount: 4,
          salaryChangePct: null,
          sampleSize: 4,
          confidence: "medium",
        },
        opinionRecords: [
          makeOpinion({
            dedupeKey: "post-1",
            evidenceType: "post",
            sentiment: "mixed",
            engagementScore: 70,
            topics: ["roadmapping", "execution"],
            signals: ["higher bar", "slower hiring"],
          }),
          makeOpinion({
            dedupeKey: "comment-1",
            evidenceType: "comment",
            sentiment: "cautious",
            engagementScore: 16,
            topics: ["career switching", "layoffs"],
            signals: ["people are switching out", "fewer openings"],
          }),
          makeOpinion({
            dedupeKey: "comment-2",
            evidenceType: "comment",
            sourceUrl: "https://example.com/comment-2",
            sentiment: "cautious",
            engagementScore: 12,
            topics: ["career switching", "layoffs"],
            signals: ["hard to get interviews", "people are switching out"],
          }),
        ],
      }),
    );

    expect(result.riskFlags).toContain(
      "Comment sentiment points to elevated transition urgency.",
    );
    expect(result.opinionSummary).toContain("Comments skew cautious");
  });
});
