export type TimeWindow = "7d" | "30d" | "90d";

export interface CareerCard {
  careerFamilyId: string;
  careerFamilyName: string;
  trendChangePct: number;
  trendIndex: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
  sampleSize: number;
  confidence: "high" | "medium" | "low";
}

export interface HomepagePayload {
  timeWindow: TimeWindow;
  updatedAt: string;
  cards: CareerCard[];
  gainers: CareerCard[];
  losers: CareerCard[];
}

export interface CareerDetailPayload {
  careerFamilyId: string;
  careerFamilyName: string;
  updatedAt: string;
  confidence: "high" | "medium" | "low";
  summary: {
    trendChangePct: number;
    trendIndex: number;
    dedupedJobCount: number;
    salaryChangePct: number | null;
    sampleSize: number;
    confidence: "high" | "medium" | "low";
  };
  trendSeries: Array<{
    label: string;
    trendIndex: number;
    dedupedJobCount: number;
    salaryChangePct: number | null;
  }>;
  subroleClusters: Array<{ name: string; jobCount: number }>;
  skillChanges: {
    rising: string[];
    falling: string[];
    fastestChanging: string[];
  };
  adjacentCareerFamilies: Array<{
    careerFamilyId: string;
    careerFamilyName: string;
  }>;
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
  confidenceRules: Record<string, string>;
  notes: string[];
}

async function loadJson<T>(path: string): Promise<T> {
  const response = await fetch(path);

  if (!response.ok) {
    throw new Error(`Failed to load ${path}: ${response.status}`);
  }

  return (await response.json()) as T;
}

export function loadHomepage(timeWindow: TimeWindow) {
  return loadJson<HomepagePayload>(`/data/homepage.${timeWindow}.json`);
}

export function loadCareers() {
  return loadJson<CareersPayload>("/data/careers.json");
}

export function loadMethodology() {
  return loadJson<MethodologyPayload>("/data/methodology.json");
}
