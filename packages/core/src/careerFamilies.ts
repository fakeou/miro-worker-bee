import type { CareerFamily } from "./types";

export const CAREER_FAMILY_CATEGORIES = [
  "engineering",
  "product",
  "operations",
  "sales",
  "design",
  "support",
] as const satisfies CareerFamily["category"][];
