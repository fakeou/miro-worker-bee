import { describe, expect, it } from "vitest";
import {
  buildCareerDetailPayload,
  buildHomepagePayload,
} from "../src/aggregate";
import { rawJobs } from "../src/fixtures/rawJobs";
import { sampleFamilies } from "../src/fixtures/sampleFamilies";

describe("sample family coverage", () => {
  it("defines between 20 and 30 career families", () => {
    expect(sampleFamilies.length).toBeGreaterThanOrEqual(20);
    expect(sampleFamilies.length).toBeLessThanOrEqual(30);
  });
});

describe("raw job fixtures", () => {
  it("cover every sample family at least once", () => {
    const coveredFamilyIds = new Set(rawJobs.map((job) => job.familyId));
    const uncoveredFamilies = sampleFamilies
      .map((family) => family.id)
      .filter((familyId) => !coveredFamilyIds.has(familyId));

    expect(uncoveredFamilies).toEqual([]);
  });

  it("include duplicates and repeat coverage for trend-oriented families", () => {
    expect(rawJobs.length).toBeGreaterThanOrEqual(12);

    const familyCounts = rawJobs.reduce<Record<string, number>>((counts, job) => {
      counts[job.familyId] = (counts[job.familyId] ?? 0) + 1;
      return counts;
    }, {});

    expect(familyCounts["frontend-engineer"]).toBeGreaterThanOrEqual(2);
    expect(familyCounts["product-manager"]).toBeGreaterThanOrEqual(2);
    expect(familyCounts["customer-success"]).toBeGreaterThanOrEqual(2);

    const duplicatePosting = rawJobs.filter(
      (job) =>
        job.title === "Frontend Engineer" &&
        job.company === "Northstar Labs" &&
        job.city === "San Francisco, CA",
    );

    expect(duplicatePosting.length).toBeGreaterThanOrEqual(2);
  });

  it("include at least one same-window duplicate signature", () => {
    const sameWindowDuplicate = rawJobs.filter(
      (job) =>
        job.familyId === "frontend-engineer" &&
        job.window === "30d" &&
        job.title === "Frontend Engineer" &&
        job.company === "Northstar Labs" &&
        job.city === "San Francisco, CA",
    );

    expect(sameWindowDuplicate.length).toBeGreaterThanOrEqual(2);
  });
});

describe("buildHomepagePayload", () => {
  it("returns cards plus top and bottom five rankings for the 30d window", () => {
    const result = buildHomepagePayload(rawJobs, sampleFamilies, "30d");

    expect(result.timeWindow).toBe("30d");
    expect(result.updatedAt).toBe("2026-03-19T12:10:00.000Z");
    expect(result.cards).toHaveLength(sampleFamilies.length);
    expect(result.gainers).toHaveLength(5);
    expect(result.losers).toHaveLength(5);
  });

  it("keeps zero-sample windows neutral instead of treating them as losers", () => {
    const result = buildHomepagePayload(rawJobs, sampleFamilies, "30d");
    const fullstackCard = result.cards.find(
      (card) => card.careerFamilyId === "fullstack-engineer",
    );

    expect(fullstackCard).toMatchObject({
      careerFamilyId: "fullstack-engineer",
      confidence: "low",
      dedupedJobCount: 0,
      trendIndex: 0,
      trendChangePct: 0,
      salaryChangePct: null,
    });
  });
});

describe("buildCareerDetailPayload", () => {
  it("returns the complete detail structure for one family", () => {
    const result = buildCareerDetailPayload(
      rawJobs,
      sampleFamilies,
      "frontend-engineer",
    );

    expect(result).toMatchObject({
      careerFamilyId: "frontend-engineer",
      careerFamilyName: "Frontend Engineer",
      updatedAt: "2026-03-19T12:10:00.000Z",
      confidence: "medium",
      summary: {
        dedupedJobCount: 2,
        sampleSize: 2,
        confidence: "medium",
      },
      skillChanges: {
        rising: [],
        falling: [],
        fastestChanging: [],
      },
      adjacentCareerFamilies: [
        {
          careerFamilyId: "backend-engineer",
          careerFamilyName: "Backend Engineer",
        },
        {
          careerFamilyId: "fullstack-engineer",
          careerFamilyName: "Full Stack Engineer",
        },
        {
          careerFamilyId: "mobile-engineer",
          careerFamilyName: "Mobile Engineer",
        },
      ],
      opinionSignals: {
        summaryWindow: "30d",
        sampleSize: 0,
        sentimentLabel: "insufficient",
        topThemes: [],
        keySignals: [],
      },
      agentInsights: {
        summaryWindow: "30d",
        riskFlags: [],
        transitionHints: [],
      },
    });

    expect(result.trendSeries).toHaveLength(3);
    expect(result.trendSeries.map((point) => point.label)).toEqual([
      "7d",
      "30d",
      "90d",
    ]);
    expect(result.opinionSignals.evidenceNote).toMatch(/insufficient|limited/i);
    expect(result.agentInsights.marketSummary).toMatch(/market/i);
    expect(result.agentInsights.opinionSummary).toMatch(/insufficient|limited/i);
    expect(result.agentInsights.confidenceExplanation).toMatch(
      /confidence|sample/i,
    );
    expect(result.subroleClusters).toEqual([
      { name: "Frontend Engineer", jobCount: 1 },
      { name: "Senior Frontend Engineer", jobCount: 1 },
    ]);
  });
});
