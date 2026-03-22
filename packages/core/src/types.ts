export type TimeWindow = "7d" | "30d" | "90d";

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
