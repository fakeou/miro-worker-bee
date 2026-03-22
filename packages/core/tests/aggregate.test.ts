import { describe, expect, it } from "vitest";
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
