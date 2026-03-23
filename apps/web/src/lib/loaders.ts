import type {
  CareerCard,
  CareerDetailPayload,
  CareersPayload,
  HomepagePayload,
  MethodologyPayload,
  TimeWindow,
} from "@career-trends/core";

export type {
  CareerCard,
  CareerDetailPayload,
  CareersPayload,
  HomepagePayload,
  MethodologyPayload,
  TimeWindow,
} from "@career-trends/core";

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
