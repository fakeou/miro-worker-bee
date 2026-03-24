export type TimeWindow = "7d" | "30d" | "90d";
export type ConfidenceLevel = "high" | "medium" | "low";

export const CAREER_FAMILY_CATEGORIES = [
  "engineering",
  "product",
  "operations",
  "sales",
  "design",
  "support",
] as const;

export type CareerFamilyCategory = (typeof CAREER_FAMILY_CATEGORIES)[number];

export interface RawJobPosting {
  id: string;
  title: string;
  company: string;
  city: string;
  salaryMin: number | null;
  salaryMax: number | null;
  postedAt: string;
  familyId: string;
  window: TimeWindow;
}

export interface CareerFamily {
  id: string;
  name: string;
  category: CareerFamilyCategory;
  subroles: string[];
}

export interface TrendChangeInput {
  jobDeltaPct: number;
  salaryDeltaPct: number;
}

export interface CareerCard {
  careerFamilyId: string;
  careerFamilyName: string;
  trendChangePct: number;
  trendIndex: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
  sampleSize: number;
  confidence: ConfidenceLevel;
}

export interface CareerSummary {
  trendChangePct: number;
  trendIndex: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
  sampleSize: number;
  confidence: ConfidenceLevel;
}

export interface HomepagePayload {
  timeWindow: TimeWindow;
  updatedAt: string;
  gainers: CareerCard[];
  losers: CareerCard[];
  cards: CareerCard[];
}

export interface TrendSeriesPoint {
  label: TimeWindow;
  trendIndex: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
}

export interface SubroleCluster {
  name: string;
  jobCount: number;
}

export interface SkillChanges {
  rising: string[];
  falling: string[];
  fastestChanging: string[];
}

export type OpinionSentimentLabel =
  | "positive"
  | "mixed"
  | "cautious"
  | "insufficient";

export interface OpinionSignalSnapshot {
  summaryWindow: "30d";
  sampleSize: number;
  sentimentLabel: OpinionSentimentLabel;
  topThemes: string[];
  keySignals: string[];
  evidenceNote: string;
}

export interface CareerAgentInsight {
  summaryWindow: "30d";
  marketSummary: string;
  opinionSummary: string;
  riskFlags: string[];
  transitionHints: string[];
  confidenceExplanation: string;
}

export interface AdjacentCareerFamily {
  careerFamilyId: string;
  careerFamilyName: string;
}

export interface CareerDetailPayload {
  careerFamilyId: string;
  careerFamilyName: string;
  updatedAt: string;
  confidence: ConfidenceLevel;
  summary: CareerSummary;
  trendSeries: TrendSeriesPoint[];
  subroleClusters: SubroleCluster[];
  skillChanges: SkillChanges;
  adjacentCareerFamilies: AdjacentCareerFamily[];
  opinionSignals: OpinionSignalSnapshot;
  agentInsights: CareerAgentInsight;
}

export interface CareersPayload {
  updatedAt: string;
  careers: CareerDetailPayload[];
}

export interface MethodologyPayload {
  updatedAt: string;
  trendFormulaVersion: string;
  weights: {
    jobDeltaPct: number;
    salaryDeltaPct: number;
  };
  confidenceRules: {
    high: string;
    medium: string;
    low: string;
  };
  notes: string[];
}
