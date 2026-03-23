import { describe, expect, it } from "vitest";
import type { RawJobPosting } from "../src/types";
import { medianSalary } from "../src/salary";

const makeJob = (
  id: string,
  salaryMin: number | null,
  salaryMax: number | null,
): RawJobPosting => ({
  id,
  title: "Data Analyst",
  company: "Signal Works",
  city: "New York, NY",
  salaryMin,
  salaryMax,
  postedAt: "2026-03-01T00:00:00.000Z",
  familyId: "data-analyst",
  window: "30d",
});

describe("medianSalary", () => {
  it("returns the median of salary midpoints", () => {
    const jobs = [
      makeJob("job-1", 100000, 140000),
      makeJob("job-2", 120000, 160000),
      makeJob("job-3", 140000, 180000),
    ];

    expect(medianSalary(jobs)).toBe(140000);
  });

  it("ignores jobs without complete salary data and returns null when none remain", () => {
    const jobsWithMissingSalary = [
      makeJob("job-1", 100000, 140000),
      makeJob("job-2", null, 160000),
      makeJob("job-3", 140000, null),
    ];

    expect(medianSalary(jobsWithMissingSalary)).toBe(120000);
    expect(medianSalary([makeJob("job-4", null, null)])).toBeNull();
  });

  it("returns the right-middle midpoint for an even number of salaries", () => {
    const jobs = [
      makeJob("job-1", 100000, 120000),
      makeJob("job-2", 120000, 140000),
      makeJob("job-3", 140000, 160000),
      makeJob("job-4", 160000, 180000),
    ];

    expect(medianSalary(jobs)).toBe(150000);
  });
});
