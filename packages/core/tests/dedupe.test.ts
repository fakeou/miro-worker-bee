import { describe, expect, it } from "vitest";
import type { RawJobPosting } from "../src/types";
import { dedupeJobs } from "../src/dedupe";

const baseJob: RawJobPosting = {
  id: "job-1",
  title: "Frontend Engineer",
  company: "Northstar Labs",
  city: "San Francisco, CA",
  salaryMin: 145000,
  salaryMax: 175000,
  postedAt: "2026-03-01T00:00:00.000Z",
  familyId: "frontend-engineer",
  window: "30d",
};

describe("dedupeJobs", () => {
  it("merges duplicate postings with the same stable signature in one family", () => {
    const jobs: RawJobPosting[] = [
      baseJob,
      {
        ...baseJob,
        id: "job-2",
        postedAt: "2026-03-02T00:00:00.000Z",
      },
    ];

    expect(dedupeJobs(jobs)).toEqual([baseJob]);
  });

  it("does not merge postings from different families or with different salaries", () => {
    const jobs: RawJobPosting[] = [
      baseJob,
      {
        ...baseJob,
        id: "job-2",
        familyId: "backend-engineer",
      },
      {
        ...baseJob,
        id: "job-3",
        salaryMax: 180000,
      },
    ];

    expect(dedupeJobs(jobs)).toEqual(jobs);
  });

  it("merges postings when only the window differs", () => {
    const jobs: RawJobPosting[] = [
      baseJob,
      {
        ...baseJob,
        id: "job-2",
        window: "7d",
      },
    ];

    expect(dedupeJobs(jobs)).toEqual([baseJob]);
  });
});
