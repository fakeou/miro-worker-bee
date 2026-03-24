import type {
  ImportedBossJobRecord,
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
  NormalizedImportedBossJobRecord,
  NormalizedImportedOpinionRecord,
  OpinionSentiment,
  TimeWindow,
} from "./types";

export const SNAPSHOT_DATE = "2026-03-23T00:00:00.000Z";

const WINDOW_RULES: Array<{ window: TimeWindow; maxDays: number }> = [
  { window: "7d", maxDays: 7 },
  { window: "30d", maxDays: 30 },
  { window: "90d", maxDays: 90 },
];

function toUtcDayStartMs(value: string) {
  const date = new Date(value);

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

function inferCareerFamilyId(text: string): string {
  const normalized = text.toLowerCase();

  if (normalized.includes("customer success")) return "customer-success";
  if (
    normalized.includes("客户成功") ||
    normalized.includes("续费") ||
    normalized.includes("流失")
  ) {
    return "customer-success";
  }
  if (
    normalized.includes("product manager") ||
    normalized.includes("roadmap") ||
    normalized.includes("prd") ||
    normalized.includes("产品经理") ||
    normalized.includes("产品")
  ) {
    return "product-manager";
  }
  if (
    normalized.includes("frontend") ||
    normalized.includes("react") ||
    normalized.includes("web") ||
    normalized.includes("前端") ||
    normalized.includes("网页")
  ) {
    return "frontend-engineer";
  }

  return "frontend-engineer";
}

function inferSkills(description: string): string[] {
  const rules = [
    { keyword: "react", value: "react" },
    { keyword: "performance", value: "performance" },
    { keyword: "roadmap", value: "roadmap" },
    { keyword: "launch", value: "launch" },
    { keyword: "renewal", value: "renewals" },
    { keyword: "onboarding", value: "onboarding" },
  ];

  return rules
    .filter((rule) => description.toLowerCase().includes(rule.keyword))
    .map((rule) => rule.value);
}

function normalizeLocation(city: string): string {
  const normalized = city.trim();
  if (normalized.toLowerCase() === "remote") {
    return "Remote";
  }

  return normalized;
}

function parseBossSalary(salaryText: string): { salaryMin: number | null; salaryMax: number | null } {
  const match = salaryText.match(/(\d+(?:\.\d+)?)k-(\d+(?:\.\d+)?)k·(\d+)薪/i);
  if (!match) {
    return { salaryMin: null, salaryMax: null };
  }

  const [, minK, maxK, months] = match;
  const monthCount = Number(months);

  return {
    salaryMin: Math.round(Number(minK) * 1000 * monthCount),
    salaryMax: Math.round(Number(maxK) * 1000 * monthCount),
  };
}

function getInclusiveWindows(timestamp: string): TimeWindow[] {
  const snapshot = toUtcDayStartMs(SNAPSHOT_DATE);
  const postedAt = toUtcDayStartMs(timestamp);
  const ageInDays = (snapshot - postedAt) / (1000 * 60 * 60 * 24);

  return WINDOW_RULES.filter((rule) => ageInDays >= 0 && ageInDays <= rule.maxDays).map((rule) => rule.window);
}

function dedupeKeyForJob(record: {
  careerFamilyId: string;
  canonicalTitle: string;
  company: string;
  locationNormalized: string;
  salaryMin: number | null;
  salaryMax: number | null;
}): string {
  return [
    record.careerFamilyId,
    record.canonicalTitle.toLowerCase(),
    record.company.toLowerCase(),
    record.locationNormalized.toLowerCase(),
    record.salaryMin ?? "na",
    record.salaryMax ?? "na",
  ].join("|");
}

function extractTopics(text: string): string[] {
  const rules = [
    { keyword: "frontend", topic: "frontend" },
    { keyword: "react", topic: "frontend" },
    { keyword: "前端", topic: "frontend" },
    { keyword: "interview", topic: "interview" },
    { keyword: "面试", topic: "interview" },
    { keyword: "一面", topic: "interview" },
    { keyword: "二面", topic: "interview" },
    { keyword: "hr面", topic: "interview" },
    { keyword: "product", topic: "product" },
    { keyword: "产品", topic: "product" },
    { keyword: "roadmap", topic: "roadmap" },
    { keyword: "路线图", topic: "roadmap" },
    { keyword: "metrics", topic: "metrics" },
    { keyword: "customer success", topic: "customer-success" },
    { keyword: "客户成功", topic: "customer-success" },
    { keyword: "renewal", topic: "renewals" },
    { keyword: "续费", topic: "renewals" },
    { keyword: "churn", topic: "churn-risk" },
    { keyword: "流失", topic: "churn-risk" },
    { keyword: "onboarding", topic: "onboarding" },
    { keyword: "入职", topic: "onboarding" },
    { keyword: "转型", topic: "transition" },
    { keyword: "转岗", topic: "transition" },
    { keyword: "失业", topic: "job-loss" },
    { keyword: "裁员", topic: "job-loss" },
    { keyword: "劝退", topic: "job-loss" },
    { keyword: "ai", topic: "ai-pressure" },
    { keyword: "人工智能", topic: "ai-pressure" },
  ];

  const normalized = text.toLowerCase();
  const topics = rules.filter((rule) => normalized.includes(rule.keyword)).map((rule) => rule.topic);
  return [...new Set(topics)];
}

function inferSentiment(text: string): OpinionSentiment {
  const normalized = text.toLowerCase();

  if (
    normalized.includes("stress") ||
    normalized.includes("tough") ||
    normalized.includes("not easy") ||
    normalized.includes("失业") ||
    normalized.includes("裁员") ||
    normalized.includes("劝退") ||
    normalized.includes("没了") ||
    normalized.includes("找不到工作") ||
    normalized.includes("降薪")
  ) {
    return "cautious";
  }

  if (
    normalized.includes("but") ||
    normalized.includes("higher expectations") ||
    normalized.includes("pressure") ||
    normalized.includes("但是") ||
    normalized.includes("但") ||
    normalized.includes("要求更高") ||
    normalized.includes("面试变难") ||
    normalized.includes("更卷") ||
    normalized.includes("压力")
  ) {
    return "mixed";
  }

  return "positive";
}

function extractKeySignals(text: string): string[] {
  const sentences = text
    .split(/(?:[!?。！？]+|\.\s+)/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  return sentences.slice(0, 2);
}

function cleanOpinionText(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();

  if (!normalized) {
    return normalized;
  }

  const suffixPattern = /[A-Za-z\u4e00-\u9fa5·_-]{2,16}\d{2}-\d{2}\d{1,6}$/;

  if (!suffixPattern.test(normalized)) {
    return normalized;
  }

  const boundaryPatterns = [
    /^(.*?[？?！!。)）])(?:[A-Za-z\u4e00-\u9fa5·_-]{2,16}\d{2}-\d{2}\d{1,6})$/,
    /^(.*?(?:一面|二面|三面|四面|终面|面经|Offer|offer|HR面|hr面|HR\+BOSS|hr\+boss|BOSS）|BOSS\)))(?:[A-Za-z\u4e00-\u9fa5·_-]{2,16}\d{2}-\d{2}\d{1,6})$/,
  ];

  const stripped =
    boundaryPatterns
      .map((pattern) => normalized.match(pattern)?.[1]?.trim() ?? "")
      .find((candidate) => candidate.length >= 4) ?? normalized;

  return stripped.length >= 4 ? stripped : normalized;
}

export function normalizeImportedBossJobs(
  records: ImportedBossJobRecord[],
): NormalizedImportedBossJobRecord[] {
  return records.flatMap((record) => {
    const careerFamilyId = inferCareerFamilyId(`${record.title} ${record.description}`);
    const canonicalTitle = record.title.trim();
    const locationNormalized = normalizeLocation(record.city);
    const { salaryMin, salaryMax } = parseBossSalary(record.salaryText);
    const skills = inferSkills(record.description);
    const windows = getInclusiveWindows(record.postedAt);
    const shared = {
      careerFamilyId,
      canonicalTitle,
      company: record.company.trim(),
      locationNormalized,
      salaryMin,
      salaryMax,
      postedAt: record.postedAt,
      skills,
      sourceUrl: record.sourceUrl,
    };

    return windows.map((window) => ({
      sourceRecordId: `${record.source}:${record.sourceJobId}`,
      ...shared,
      window,
      dedupeKey: `${dedupeKeyForJob(shared)}|${window}`,
    }));
  });
}

export function normalizeImportedXiaohongshuPosts(
  records: ImportedXiaohongshuPostRecord[],
): NormalizedImportedOpinionRecord[] {
  return records.map((record) => {
    const cleanedTitle = cleanOpinionText(record.title);
    const cleanedContent = cleanOpinionText(record.content);
    const combinedText =
      cleanedContent && cleanedContent !== cleanedTitle
        ? `${cleanedTitle} ${cleanedContent}`
        : cleanedTitle;
    const careerFamilyId = inferCareerFamilyId(combinedText);
    const topics = extractTopics(combinedText);
    const sentiment = inferSentiment(combinedText);
    const keySignals = extractKeySignals(combinedText);
    const engagementScore =
      record.engagement.likes + record.engagement.comments * 2 + record.engagement.saves * 3;

    return {
      sourceRecordId: `${record.source}:${record.sourcePostId}`,
      evidenceType: "post",
      careerFamilyId,
      topics,
      sentiment,
      keySignals,
      sampleEvidence: keySignals[0] ?? record.title,
      engagementScore,
      publishedAt: record.publishedAt,
      dedupeKey: [
        careerFamilyId,
        record.sourcePostId,
        record.publishedAt,
      ].join("|"),
      sourceUrl: record.sourceUrl,
    };
  });
}

export function normalizeImportedXiaohongshuComments(
  records: ImportedXiaohongshuCommentRecord[],
): NormalizedImportedOpinionRecord[] {
  return records.map((record) => {
    const cleanedPostTitle = cleanOpinionText(record.postTitle);
    const cleanedContent = cleanOpinionText(record.content);
    const classificationText =
      cleanedPostTitle && cleanedPostTitle !== cleanedContent
        ? `${cleanedPostTitle} ${cleanedContent}`
        : cleanedContent || cleanedPostTitle;
    const careerFamilyId = inferCareerFamilyId(classificationText);
    const topics = extractTopics(classificationText);
    const sentiment = inferSentiment(classificationText);
    const keySignals = extractKeySignals(cleanedContent || cleanedPostTitle);
    const sampleEvidence = (keySignals[0] ?? cleanedContent) || cleanedPostTitle;
    const engagementScore = record.engagement.likes + record.engagement.replies * 2;

    return {
      sourceRecordId: `${record.source}:${record.sourceCommentId}`,
      evidenceType: "comment",
      careerFamilyId,
      topics,
      sentiment,
      keySignals,
      sampleEvidence,
      engagementScore,
      publishedAt: record.publishedAt,
      dedupeKey: [
        careerFamilyId,
        record.sourcePostId,
        record.sourceCommentId,
        record.publishedAt,
      ].join("|"),
      sourceUrl: record.sourceUrl,
    };
  });
}
