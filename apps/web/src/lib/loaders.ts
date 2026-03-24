import type {
  CareerCard,
  CareerDetailPayload,
  CareersPayload,
  HomepagePayload,
  MethodologyPayload,
  TimeWindow,
} from "@career-trends/core";

export interface DataServiceStatus {
  phase: "initializing" | "ready" | "refreshing" | "error";
  hasData: boolean;
  latestSuccessfulSyncAt: string | null;
  latestAttemptedSyncAt: string | null;
  latestErrorMessage: string | null;
  latestSyncStats: {
    jobSourceCount: number;
    opinionSourceCount: number;
    jobCacheHits: number;
    jobCacheMisses: number;
    opinionCacheHits: number;
    opinionCacheMisses: number;
  } | null;
}

export type {
  CareerCard,
  CareerDetailPayload,
  CareersPayload,
  HomepagePayload,
  MethodologyPayload,
  TimeWindow,
} from "@career-trends/core";

export class DataNotReadyError extends Error {
  constructor(public readonly status: DataServiceStatus) {
    super("Dataset is still initializing");
  }
}

async function loadJson<T>(path: string): Promise<T> {
  const response = await fetch(path);

  if (response.status === 503) {
    throw new DataNotReadyError(
      (await response.json()) as DataServiceStatus,
    );
  }

  if (!response.ok) {
    throw new Error(`Failed to load ${path}: ${response.status}`);
  }

  return (await response.json()) as T;
}

export function loadHomepage(timeWindow: TimeWindow) {
  return loadJson<HomepagePayload>(`/api/homepage/${timeWindow}`);
}

export function loadCareers() {
  return loadJson<CareersPayload>("/api/careers");
}

export function loadMethodology() {
  return loadJson<MethodologyPayload>("/api/methodology");
}

export function loadDataServiceStatus() {
  return loadJson<DataServiceStatus>("/api/status");
}
