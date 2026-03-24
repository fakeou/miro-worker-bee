export type TimeWindow = "7d" | "30d" | "90d";

export interface ImportedBossJobRecord {
  source: "boss";
  sourceJobId: string;
  title: string;
  company: string;
  city: string;
  salaryText: string;
  postedAt: string;
  description: string;
  sourceUrl: string;
}

export interface ImportedXiaohongshuPostEngagement {
  likes: number;
  comments: number;
  saves: number;
}

export interface ImportedXiaohongshuPostRecord {
  source: "xiaohongshu";
  sourcePostId: string;
  title: string;
  content: string;
  publishedAt: string;
  engagement: ImportedXiaohongshuPostEngagement;
  sourceUrl: string;
}

export interface ImportedXiaohongshuCommentEngagement {
  likes: number;
  replies: number;
}

export interface ImportedXiaohongshuCommentRecord {
  source: "xiaohongshu-comment";
  sourceCommentId: string;
  sourcePostId: string;
  postTitle: string;
  content: string;
  publishedAt: string;
  engagement: ImportedXiaohongshuCommentEngagement;
  sourceUrl: string;
}

export interface NormalizedImportedBossJobRecord {
  sourceRecordId: string;
  careerFamilyId: string;
  canonicalTitle: string;
  company: string;
  locationNormalized: string;
  salaryMin: number | null;
  salaryMax: number | null;
  postedAt: string;
  window: TimeWindow;
  skills: string[];
  dedupeKey: string;
  sourceUrl: string;
}

export type OpinionSentiment = "positive" | "mixed" | "cautious";
export type OpinionEvidenceType = "post" | "comment";

export interface NormalizedImportedOpinionRecord {
  sourceRecordId: string;
  evidenceType: OpinionEvidenceType;
  careerFamilyId: string;
  topics: string[];
  sentiment: OpinionSentiment;
  keySignals: string[];
  sampleEvidence: string;
  engagementScore: number;
  publishedAt: string;
  dedupeKey: string;
  sourceUrl: string;
}
