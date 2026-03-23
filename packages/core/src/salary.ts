import type { RawJobPosting } from "./types";

const hasCompleteSalary = (
  job: RawJobPosting,
): job is RawJobPosting & { salaryMin: number; salaryMax: number } =>
  job.salaryMin !== null && job.salaryMax !== null;

export const medianSalary = (jobs: RawJobPosting[]): number | null => {
  const midpoints = jobs
    .filter(hasCompleteSalary)
    .map((job) => (job.salaryMin + job.salaryMax) / 2)
    .sort((left, right) => left - right);

  if (midpoints.length === 0) {
    return null;
  }

  const middle = Math.floor(midpoints.length / 2);
  return midpoints[middle];
};
