export type ConfidenceLevel = "high" | "medium" | "low";

export interface AdjacentCareerFamily {
  careerFamilyId: string;
  careerFamilyName: string;
}

export interface CareerMarketSummaryInput {
  careerFamilyId: string;
  careerFamilyName: string;
  trendIndex: number;
  trendChangePct: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
  sampleSize: number;
  confidence: ConfidenceLevel;
}

export interface NormalizedOpinionRecord {
  careerFamilyId: string;
  evidenceType: "post" | "comment";
  topics: string[];
  sentiment: "positive" | "mixed" | "cautious";
  signals: string[];
  engagementScore: number;
  publishedAt: string;
  dedupeKey: string;
  sourceUrl: string;
}

export interface AgentAnalysisInput {
  marketSummary: CareerMarketSummaryInput;
  opinionRecords: NormalizedOpinionRecord[];
  adjacentCareerFamilies: AdjacentCareerFamily[];
}

export interface CareerAgentInsight {
  marketSummary: string;
  opinionSummary: string;
  riskFlags: string[];
  transitionHints: string[];
  confidenceExplanation: string;
}

interface RankedItem {
  value: string;
  count: number;
  firstIndex: number;
}

function formatSignedPercent(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatTrendSignal(value: number): string {
  if (value === 0) {
    return "a flat trend signal";
  }

  return `a ${formatSignedPercent(value)} trend signal`;
}

function formatPlural(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

function rankByCountAndFirstSeen(values: string[]): RankedItem[] {
  const counts = new Map<string, RankedItem>();

  values.forEach((value, index) => {
    const existing = counts.get(value);

    if (existing) {
      existing.count += 1;
      return;
    }

    counts.set(value, {
      value,
      count: 1,
      firstIndex: index,
    });
  });

  return [...counts.values()].sort((left, right) => {
    if (right.count !== left.count) {
      return right.count - left.count;
    }

    return left.firstIndex - right.firstIndex;
  });
}

function rankSignals(values: string[]): string[] {
  const counts = new Map<string, number>();

  values.forEach((value) => {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return [...counts.entries()]
    .sort((left, right) => {
      if (right[1] !== left[1]) {
        return right[1] - left[1];
      }

      return left[0].localeCompare(right[0]);
    })
    .map(([value]) => value);
}

function joinList(values: string[]): string {
  if (values.length === 0) {
    return "";
  }

  if (values.length === 1) {
    return values[0];
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }

  return `${values.slice(0, -1).join(", ")}, and ${values.at(-1)}`;
}

function hasInsufficientOpinionEvidence(records: NormalizedOpinionRecord[]): boolean {
  return records.length < 2;
}

function getCommentRecords(records: NormalizedOpinionRecord[]) {
  return records.filter((record) => record.evidenceType === "comment");
}

function dominantSentiment(records: NormalizedOpinionRecord[]): "positive" | "mixed" | "cautious" {
  const counts = records.reduce<Record<NormalizedOpinionRecord["sentiment"], number>>(
    (acc, record) => {
      acc[record.sentiment] += 1;
      return acc;
    },
    {
      positive: 0,
      mixed: 0,
      cautious: 0,
    },
  );

  if (counts.positive >= counts.mixed && counts.positive >= counts.cautious) {
    return "positive";
  }

  if (counts.cautious > counts.mixed) {
    return "cautious";
  }

  return "mixed";
}

function buildMarketSummary(input: CareerMarketSummaryInput): string {
  const jobText = formatPlural(
    input.dedupedJobCount,
    "deduplicated job",
    "deduplicated jobs",
  );

  if (input.confidence === "low" || input.sampleSize <= 1) {
    return `Evidence is limited for ${input.careerFamilyName} right now: ${jobText}, ${formatTrendSignal(
      input.trendChangePct,
    )}, and ${
      input.salaryChangePct === null
        ? "no salary movement available."
        : `available salary movement at ${formatSignedPercent(input.salaryChangePct)}.`
    }`;
  }

  const marketDirection =
    input.trendChangePct > 0
      ? "improving market momentum"
      : input.trendChangePct < 0
        ? "softening market momentum"
        : "a flat market backdrop";

  return `${input.careerFamilyName} shows ${marketDirection} with ${jobText}, a ${formatSignedPercent(
    input.trendChangePct,
  )} trend shift, and ${
    input.salaryChangePct === null
      ? "no salary movement available."
      : `available salary movement at ${formatSignedPercent(input.salaryChangePct)}.`
  }`;
}

function buildOpinionSummary(
  careerFamilyName: string,
  records: NormalizedOpinionRecord[],
): string {
  if (hasInsufficientOpinionEvidence(records)) {
    return `There is insufficient evidence to make a strong claim from opinion activity for ${careerFamilyName} right now.`;
  }

  const topicList = rankByCountAndFirstSeen(records.flatMap((record) => record.topics))
    .slice(0, 3)
    .map((item) => item.value);
  const signalList = rankSignals(records.flatMap((record) => record.signals)).slice(0, 3);
  const sentiment = dominantSentiment(records);
  const sentimentPhrase =
    sentiment === "positive"
      ? "mostly positive"
      : sentiment === "cautious"
        ? "mostly cautious"
        : "mixed";
  const baseSummary = `Discussion is ${sentimentPhrase} around ${joinList(
    topicList,
  )}, with repeated signals around ${joinList(signalList)}.`;
  const commentRecords = getCommentRecords(records);

  if (
    commentRecords.length >= 2 &&
    dominantSentiment(commentRecords) === "cautious"
  ) {
    return `${baseSummary} Comments skew cautious in the current window.`;
  }

  return baseSummary;
}

function buildRiskFlags(
  marketSummary: CareerMarketSummaryInput,
  opinionRecords: NormalizedOpinionRecord[],
): string[] {
  const riskFlags: string[] = [];
  const commentRecords = getCommentRecords(opinionRecords);

  if (marketSummary.confidence === "low" || marketSummary.sampleSize <= 2) {
    riskFlags.push("Low market sample size.");
  }

  if (opinionRecords.length <= 1) {
    riskFlags.push("Low opinion evidence.");
  }

  if (marketSummary.salaryChangePct === null && marketSummary.sampleSize > 1) {
    riskFlags.push("Salary data is missing for the current market window.");
  }

  const averageEngagement =
    opinionRecords.length === 0
      ? 0
      : opinionRecords.reduce((sum, record) => sum + record.engagementScore, 0) /
        opinionRecords.length;

  if (
    opinionRecords.length >= 2 &&
    averageEngagement >= 70 &&
    marketSummary.trendChangePct < 0 &&
    (marketSummary.confidence === "low" || marketSummary.dedupedJobCount <= 3)
  ) {
    riskFlags.push("Opinion activity is elevated while market momentum is weak.");
  }

  if (
    commentRecords.length >= 2 &&
    dominantSentiment(commentRecords) === "cautious"
  ) {
    riskFlags.push("Comment sentiment points to elevated transition urgency.");
  }

  return riskFlags;
}

function buildTransitionHints(
  adjacentCareerFamilies: AdjacentCareerFamily[],
  marketSummary: CareerMarketSummaryInput,
  opinionRecords: NormalizedOpinionRecord[],
): string[] {
  if (
    adjacentCareerFamilies.length === 0 ||
    marketSummary.confidence === "low" ||
    hasInsufficientOpinionEvidence(opinionRecords)
  ) {
    return [];
  }

  return adjacentCareerFamilies.slice(0, 2).map(
    (career) =>
      `${career.careerFamilyName} looks adjacent because nearby planning and coordination work can carry over from the current market context.`,
  );
}

function buildConfidenceExplanation(
  marketSummary: CareerMarketSummaryInput,
  opinionRecords: NormalizedOpinionRecord[],
): string {
  if (
    marketSummary.confidence === "low" ||
    marketSummary.sampleSize <= 1 ||
    opinionRecords.length <= 1
  ) {
    return `Confidence is limited because market evidence is ${marketSummary.confidence}-confidence with ${marketSummary.sampleSize} sample${
      marketSummary.sampleSize === 1 ? "" : "s"
    } and opinion evidence includes only ${opinionRecords.length} normalized record${
      opinionRecords.length === 1 ? "" : "s"
    }.`;
  }

  return `Confidence is ${marketSummary.confidence} because market evidence is ${marketSummary.confidence}-confidence with ${marketSummary.sampleSize} samples and opinion evidence includes ${opinionRecords.length} normalized records.`;
}

export function buildCareerInsights(
  input: AgentAnalysisInput,
): CareerAgentInsight {
  return {
    marketSummary: buildMarketSummary(input.marketSummary),
    opinionSummary: buildOpinionSummary(
      input.marketSummary.careerFamilyName,
      input.opinionRecords,
    ),
    riskFlags: buildRiskFlags(input.marketSummary, input.opinionRecords),
    transitionHints: buildTransitionHints(
      input.adjacentCareerFamilies,
      input.marketSummary,
      input.opinionRecords,
    ),
    confidenceExplanation: buildConfidenceExplanation(
      input.marketSummary,
      input.opinionRecords,
    ),
  };
}
