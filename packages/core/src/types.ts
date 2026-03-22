export type TimeWindow = "7d" | "30d" | "90d";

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
  category:
    | "engineering"
    | "product"
    | "operations"
    | "sales"
    | "design"
    | "support";
  subroles: string[];
}
