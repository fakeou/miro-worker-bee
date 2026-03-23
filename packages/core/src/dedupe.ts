import type { RawJobPosting } from "./types";

const toSignature = (job: RawJobPosting): string =>
  [
    job.familyId,
    job.window,
    job.title,
    job.company,
    job.city,
    job.salaryMin ?? "null",
    job.salaryMax ?? "null",
  ].join("::");

export const dedupeJobs = (jobs: RawJobPosting[]): RawJobPosting[] => {
  const seen = new Set<string>();
  const deduped: RawJobPosting[] = [];

  for (const job of jobs) {
    const signature = toSignature(job);

    if (seen.has(signature)) {
      continue;
    }

    seen.add(signature);
    deduped.push(job);
  }

  return deduped;
};
