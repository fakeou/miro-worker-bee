import type { TrendChangeInput } from "./types";

export const TREND_FORMULA_VERSION = "v1-weighted-deltas";

export const TREND_WEIGHTS = {
  jobDeltaPct: 0.7,
  salaryDeltaPct: 0.3,
} as const;

// Formula v1 is intentionally simple and documented so generated payloads stay stable.
export const computeTrendChange = ({
  jobDeltaPct,
  salaryDeltaPct,
}: TrendChangeInput): number =>
  jobDeltaPct * TREND_WEIGHTS.jobDeltaPct +
  salaryDeltaPct * TREND_WEIGHTS.salaryDeltaPct;
