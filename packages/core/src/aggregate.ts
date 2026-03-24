import { dedupeJobs } from "./dedupe";
import { medianSalary } from "./salary";
import {
  computeTrendChange,
  TREND_FORMULA_VERSION,
  TREND_WEIGHTS,
} from "./trend";
import type {
  CareerAgentInsight,
  CareerCard,
  CareerDetailPayload,
  CareerFamily,
  CareersPayload,
  CareerSummary,
  ConfidenceLevel,
  HomepagePayload,
  MethodologyPayload,
  OpinionSignalSnapshot,
  RawJobPosting,
  SkillChanges,
  SubroleCluster,
  TimeWindow,
  TrendSeriesPoint,
} from "./types";

const TIME_WINDOWS: TimeWindow[] = ["7d", "30d", "90d"];

const WINDOW_DAYS: Record<TimeWindow, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

const EMPTY_SKILL_CHANGES: SkillChanges = {
  rising: [],
  falling: [],
  fastestChanging: [],
};

const EMPTY_OPINION_SIGNALS: OpinionSignalSnapshot = {
  summaryWindow: "30d",
  sampleSize: 0,
  sentimentLabel: "insufficient",
  topThemes: [],
  keySignals: [],
  evidenceNote:
    "Opinion evidence is insufficient in this reference dataset for the current summary window.",
};

const buildFallbackAgentInsights = (
  family: CareerFamily,
  metrics: WindowMetrics,
): CareerAgentInsight => ({
  summaryWindow: "30d",
  marketSummary: `${family.name} market context is based on the generated ${metrics.sampleSize > 0 ? "market sample" : "reference baseline"} for the current summary window.`,
  opinionSummary:
    "Opinion evidence is limited in this reference dataset, so the detail page stays focused on market metrics.",
  riskFlags: [],
  transitionHints: [],
  confidenceExplanation: `Market confidence is ${metrics.confidence} because the current summary window contains ${metrics.sampleSize} deduplicated posting${metrics.sampleSize === 1 ? "" : "s"}.`,
});

interface WindowMetrics {
  dedupedJobs: RawJobPosting[];
  dedupedJobCount: number;
  sampleSize: number;
  postingsPerDay: number;
  medianSalaryValue: number | null;
  confidence: ConfidenceLevel;
  salaryChangePct: number | null;
  trendChangePct: number;
  trendIndex: number;
}

const roundNumber = (value: number): number =>
  Number(value.toFixed(2));

const average = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const getConfidence = (sampleSize: number): ConfidenceLevel => {
  if (sampleSize >= 3) {
    return "high";
  }

  if (sampleSize === 2) {
    return "medium";
  }

  return "low";
};

const getUpdatedAt = (jobs: RawJobPosting[]): string =>
  jobs.reduce((latest, job) => (job.postedAt > latest ? job.postedAt : latest), jobs[0]?.postedAt ?? "");

const getWindowMetrics = (
  jobs: RawJobPosting[],
  familyId: string,
): Record<TimeWindow, WindowMetrics> => {
  const baseMetrics = Object.fromEntries(
    TIME_WINDOWS.map((window) => {
      const dedupedJobs = dedupeJobs(
        jobs.filter((job) => job.familyId === familyId && job.window === window),
      );
      const dedupedJobCount = dedupedJobs.length;
      const medianSalaryValue = medianSalary(dedupedJobs);

      return [
        window,
        {
          dedupedJobs,
          dedupedJobCount,
          sampleSize: dedupedJobCount,
          postingsPerDay: dedupedJobCount / WINDOW_DAYS[window],
          medianSalaryValue,
          confidence: getConfidence(dedupedJobCount),
          salaryChangePct: null,
          trendChangePct: 0,
          trendIndex: 0,
        } satisfies WindowMetrics,
      ];
    }),
  ) as Record<TimeWindow, WindowMetrics>;

  const postingsBaseline = average(
    TIME_WINDOWS.map((window) => baseMetrics[window])
      .filter((metrics) => metrics.dedupedJobCount > 0)
      .map((metrics) => metrics.postingsPerDay),
  );

  const salaryBaselineValues = TIME_WINDOWS.map((window) => baseMetrics[window].medianSalaryValue).filter(
    (value): value is number => value !== null,
  );
  const salaryBaseline =
    salaryBaselineValues.length > 0 ? average(salaryBaselineValues) : null;

  return Object.fromEntries(
    TIME_WINDOWS.map((window) => {
      const metrics = baseMetrics[window];
      if (metrics.dedupedJobCount === 0) {
        return [
          window,
          {
            ...metrics,
            salaryChangePct: null,
            trendIndex: 0,
            trendChangePct: 0,
          } satisfies WindowMetrics,
        ];
      }

      const jobDeltaPct =
        postingsBaseline === 0
          ? 0
          : ((metrics.postingsPerDay - postingsBaseline) / postingsBaseline) * 100;
      const salaryChangePct =
        metrics.medianSalaryValue === null || salaryBaseline === null
          ? null
          : ((metrics.medianSalaryValue - salaryBaseline) / salaryBaseline) * 100;
      const salaryDeltaPct = salaryChangePct ?? 0;
      const trendIndex = computeTrendChange({
        jobDeltaPct,
        salaryDeltaPct,
      });

      return [
        window,
        {
          ...metrics,
          salaryChangePct:
            salaryChangePct === null ? null : roundNumber(salaryChangePct),
          trendIndex: roundNumber(trendIndex),
          trendChangePct: roundNumber(trendIndex),
        } satisfies WindowMetrics,
      ];
    }),
  ) as Record<TimeWindow, WindowMetrics>;
};

const toCareerCard = (
  family: CareerFamily,
  metrics: WindowMetrics,
): CareerCard => ({
  careerFamilyId: family.id,
  careerFamilyName: family.name,
  trendChangePct: metrics.trendChangePct,
  trendIndex: metrics.trendIndex,
  dedupedJobCount: metrics.dedupedJobCount,
  salaryChangePct: metrics.salaryChangePct,
  sampleSize: metrics.sampleSize,
  confidence: metrics.confidence,
});

const toCareerSummary = (metrics: WindowMetrics): CareerSummary => ({
  trendChangePct: metrics.trendChangePct,
  trendIndex: metrics.trendIndex,
  dedupedJobCount: metrics.dedupedJobCount,
  salaryChangePct: metrics.salaryChangePct,
  sampleSize: metrics.sampleSize,
  confidence: metrics.confidence,
});

const buildSubroleClusters = (
  family: CareerFamily,
  dedupedJobs: RawJobPosting[],
): SubroleCluster[] => {
  if (dedupedJobs.length === 0) {
    return family.subroles.slice(0, 3).map((name) => ({
      name,
      jobCount: 0,
    }));
  }

  const titleCounts = dedupedJobs.reduce<Record<string, number>>((counts, job) => {
    counts[job.title] = (counts[job.title] ?? 0) + 1;
    return counts;
  }, {});

  return Object.entries(titleCounts)
    .map(([name, jobCount]) => ({ name, jobCount }))
    .sort((left, right) => {
      if (right.jobCount !== left.jobCount) {
        return right.jobCount - left.jobCount;
      }

      return left.name.localeCompare(right.name);
    })
    .slice(0, 3);
};

const getFamilyById = (
  families: CareerFamily[],
  familyId: string,
): CareerFamily => {
  const family = families.find((candidate) => candidate.id === familyId);

  if (!family) {
    throw new Error(`Unknown career family: ${familyId}`);
  }

  return family;
};

export const buildHomepagePayload = (
  jobs: RawJobPosting[],
  families: CareerFamily[],
  timeWindow: TimeWindow,
): HomepagePayload => {
  const cards = families.map((family) =>
    toCareerCard(family, getWindowMetrics(jobs, family.id)[timeWindow]),
  );
  const rankedCards = [...cards].sort((left, right) => {
    if (right.trendIndex !== left.trendIndex) {
      return right.trendIndex - left.trendIndex;
    }

    return right.dedupedJobCount - left.dedupedJobCount;
  });

  return {
    timeWindow,
    updatedAt: getUpdatedAt(jobs),
    cards,
    gainers: rankedCards.slice(0, 5),
    losers: [...rankedCards].reverse().slice(0, 5),
  };
};

export const buildCareerDetailPayload = (
  jobs: RawJobPosting[],
  families: CareerFamily[],
  familyId: string,
  summaryWindow: TimeWindow = "30d",
): CareerDetailPayload => {
  const family = getFamilyById(families, familyId);
  const metricsByWindow = getWindowMetrics(jobs, familyId);
  const trendSeries: TrendSeriesPoint[] = TIME_WINDOWS.map((window) => ({
    label: window,
    trendIndex: metricsByWindow[window].trendIndex,
    dedupedJobCount: metricsByWindow[window].dedupedJobCount,
    salaryChangePct: metricsByWindow[window].salaryChangePct,
  }));

  return {
    careerFamilyId: family.id,
    careerFamilyName: family.name,
    updatedAt: getUpdatedAt(jobs),
    confidence: metricsByWindow[summaryWindow].confidence,
    summary: toCareerSummary(metricsByWindow[summaryWindow]),
    trendSeries,
    subroleClusters: buildSubroleClusters(
      family,
      metricsByWindow[summaryWindow].dedupedJobs,
    ),
    skillChanges: EMPTY_SKILL_CHANGES,
    adjacentCareerFamilies: families
      .filter(
        (candidate) =>
          candidate.category === family.category && candidate.id !== family.id,
      )
      .slice(0, 3)
      .map((candidate) => ({
        careerFamilyId: candidate.id,
        careerFamilyName: candidate.name,
      })),
    opinionSignals: EMPTY_OPINION_SIGNALS,
    agentInsights: buildFallbackAgentInsights(
      family,
      metricsByWindow[summaryWindow],
    ),
  };
};

export const buildCareersPayload = (
  jobs: RawJobPosting[],
  families: CareerFamily[],
): CareersPayload => ({
  updatedAt: getUpdatedAt(jobs),
  careers: families.map((family) =>
    buildCareerDetailPayload(jobs, families, family.id),
  ),
});

export const buildMethodologyPayload = (
  jobs: RawJobPosting[],
): MethodologyPayload => ({
  updatedAt: getUpdatedAt(jobs),
  trendFormulaVersion: TREND_FORMULA_VERSION,
  weights: { ...TREND_WEIGHTS },
  confidenceRules: {
    high: "sampleSize >= 3",
    medium: "sampleSize === 2",
    low: "sampleSize <= 1",
  },
  notes: [
    "Each family is deduplicated within each time window before aggregation.",
    "Job demand is normalized as postings-per-day for 7d, 30d, and 90d windows.",
    "jobDeltaPct compares the current window against the average postings-per-day across the family's windows with postings.",
    "salaryDeltaPct compares the current window median salary against the average median salary across the family's windows with salary data.",
    "If the current window does not have enough salary data, salaryDeltaPct is treated as 0 for trend scoring and salaryChangePct is emitted as null.",
    "trendChangePct matches trendIndex in V1 for a single deterministic score.",
  ],
});
