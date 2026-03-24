import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  buildCareersPayload,
  buildHomepagePayload,
  buildMethodologyPayload,
  rawJobs,
  sampleFamilies,
  type CareerAgentInsight,
  type OpinionSignalSnapshot,
  type RawJobPosting,
} from "../../core/src/index.ts";
import {
  SNAPSHOT_DATE,
  importedBossJobs,
  loadRuntimeImportedXiaohongshuComments,
  loadRuntimeImportedXiaohongshuPosts,
  normalizeImportedBossJobs,
  normalizeImportedXiaohongshuComments,
  normalizeImportedXiaohongshuPosts,
  type NormalizedImportedBossJobRecord,
  type NormalizedImportedOpinionRecord,
} from "../../ingestion/src/index.ts";
import {
  buildCareerInsights,
  type NormalizedOpinionRecord as AgentOpinionRecord,
} from "../../agent-analysis/src/index.ts";
import {
  buildCareerInsightsWithLlm,
  type LlmCareerInsight,
} from "../../llm-analysis/src/index.ts";

export interface ReferenceArtifacts {
  normalizedJobs: NormalizedImportedBossJobRecord[];
  normalizedOpinions: NormalizedImportedOpinionRecord[];
  homepage7d: ReturnType<typeof buildHomepagePayload>;
  homepage30d: ReturnType<typeof buildHomepagePayload>;
  homepage90d: ReturnType<typeof buildHomepagePayload>;
  careers: ReturnType<typeof buildCareersPayload>;
  methodology: ReturnType<typeof buildMethodologyPayload>;
}

export interface BuildArtifactsInput {
  normalizedJobs: NormalizedImportedBossJobRecord[];
  normalizedOpinions: NormalizedImportedOpinionRecord[];
}

export interface BuildArtifactsWithAnalyzerOptions {
  analyzerMode?: "rule" | "llm";
  llmAnalyzer?: (
    input: Parameters<typeof buildCareerInsights>[0],
  ) => Promise<LlmCareerInsight>;
}

async function resolveCareerInsights(
  analyzerInput: Parameters<typeof buildCareerInsights>[0],
  options: BuildArtifactsWithAnalyzerOptions,
) {
  const ruleInsights = buildCareerInsights(analyzerInput);

  if (options.analyzerMode !== "llm") {
    return ruleInsights;
  }

  try {
    return await (options.llmAnalyzer ?? buildCareerInsightsWithLlm)(analyzerInput);
  } catch (error) {
    console.warn(
      `[llm-analysis] falling back to rule insights for ${analyzerInput.marketSummary.careerFamilyId}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return ruleInsights;
  }
}

function toUtcDayStartMs(value: string) {
  const date = new Date(value);

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

function rankItems(values: string[]) {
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

function isWithinThirtyDays(timestamp: string) {
  const snapshot = toUtcDayStartMs(SNAPSHOT_DATE);
  const publishedAt = toUtcDayStartMs(timestamp);
  const ageInDays = (snapshot - publishedAt) / (1000 * 60 * 60 * 24);

  return ageInDays >= 0 && ageInDays <= 30;
}

function toRawJobPosting(record: NormalizedImportedBossJobRecord): RawJobPosting {
  return {
    id: record.sourceRecordId,
    title: record.canonicalTitle,
    company: record.company,
    city: record.locationNormalized,
    salaryMin: record.salaryMin,
    salaryMax: record.salaryMax,
    postedAt: record.postedAt,
    familyId: record.careerFamilyId,
    window: record.window,
  };
}

function toOpinionSignalSnapshot(records: AgentOpinionRecord[]): OpinionSignalSnapshot {
  if (records.length < 2) {
    return {
      summaryWindow: "30d",
      sampleSize: records.length,
      sentimentLabel: "insufficient",
      topThemes: [],
      keySignals: [],
      evidenceNote:
        records.length === 0
          ? "No imported Xiaohongshu-style evidence was mapped into the current 30d summary window."
          : "Only one imported Xiaohongshu-style post or comment was mapped into the current 30d summary window, so the signal is treated as insufficient.",
    };
  }

  const sentimentCounts = records.reduce<Record<"positive" | "mixed" | "cautious", number>>(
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

  const sentimentLabel =
    sentimentCounts.positive >= sentimentCounts.mixed &&
    sentimentCounts.positive >= sentimentCounts.cautious
      ? "positive"
      : sentimentCounts.cautious > sentimentCounts.mixed
        ? "cautious"
        : "mixed";

  return {
    summaryWindow: "30d",
    sampleSize: records.length,
    sentimentLabel,
    topThemes: rankItems(records.flatMap((record) => record.topics)).slice(0, 3),
    keySignals: rankItems(records.flatMap((record) => record.signals)).slice(0, 3),
    evidenceNote: `Based on ${records.length} imported Xiaohongshu-style posts and comments mapped into the current 30d summary window.`,
  };
}

export function buildReferenceArtifactsFromNormalized(
  input: BuildArtifactsInput,
): ReferenceArtifacts {
  const opinionRecordsForSummary = input.normalizedOpinions
    .filter((record) => isWithinThirtyDays(record.publishedAt))
    .map(
      (record): AgentOpinionRecord => ({
        careerFamilyId: record.careerFamilyId,
        evidenceType: record.evidenceType,
        topics: record.topics,
        sentiment: record.sentiment,
        signals: record.keySignals,
        engagementScore: record.engagementScore,
        publishedAt: record.publishedAt,
        dedupeKey: record.dedupeKey,
        sourceUrl: record.sourceUrl,
      }),
    );

  const mergedJobs = [
    ...rawJobs,
    ...input.normalizedJobs.map((record) => toRawJobPosting(record)),
  ];
  const baseCareersPayload = buildCareersPayload(mergedJobs, sampleFamilies);
  const careers = {
    ...baseCareersPayload,
    careers: baseCareersPayload.careers.map((career) => {
      const opinionRecords = opinionRecordsForSummary.filter(
        (record) => record.careerFamilyId === career.careerFamilyId,
      );

      const opinionSignals = toOpinionSignalSnapshot(opinionRecords);
      const insights = buildCareerInsights({
        marketSummary: {
          careerFamilyId: career.careerFamilyId,
          careerFamilyName: career.careerFamilyName,
          trendIndex: career.summary.trendIndex,
          trendChangePct: career.summary.trendChangePct,
          dedupedJobCount: career.summary.dedupedJobCount,
          salaryChangePct: career.summary.salaryChangePct,
          sampleSize: career.summary.sampleSize,
          confidence: career.summary.confidence,
        },
        opinionRecords,
        adjacentCareerFamilies: career.adjacentCareerFamilies,
      });
      const agentInsights: CareerAgentInsight = {
        summaryWindow: "30d",
        marketSummary: insights.marketSummary,
        opinionSummary: insights.opinionSummary,
        riskFlags: insights.riskFlags,
        transitionHints: insights.transitionHints,
        confidenceExplanation: insights.confidenceExplanation,
      };

      return {
        ...career,
        opinionSignals,
        agentInsights,
      };
    }),
  };

  const methodology = buildMethodologyPayload(mergedJobs);
  methodology.notes = [
    ...methodology.notes,
    "Imported source categories currently include Boss-style job records plus Xiaohongshu-style opinion posts and comments.",
    `A fixed snapshot date of ${SNAPSHOT_DATE} is used to assign deterministic 7d, 30d, and 90d windows.`,
    "Opinion signals remain detail-only context and do not change homepage trend ranking in V1.",
    "Agent insights are generated offline as deterministic structured summaries rather than live model calls.",
    "Opinion and insight sections share the 30d summary window and downgrade to insufficient evidence when sample size is too low.",
  ];

  return {
    normalizedJobs: input.normalizedJobs,
    normalizedOpinions: input.normalizedOpinions,
    homepage7d: buildHomepagePayload(mergedJobs, sampleFamilies, "7d"),
    homepage30d: buildHomepagePayload(mergedJobs, sampleFamilies, "30d"),
    homepage90d: buildHomepagePayload(mergedJobs, sampleFamilies, "90d"),
    careers,
    methodology,
  };
}

export async function buildReferenceArtifactsFromNormalizedWithAnalyzer(
  input: BuildArtifactsInput,
  options: BuildArtifactsWithAnalyzerOptions = {},
): Promise<ReferenceArtifacts> {
  const opinionRecordsForSummary = input.normalizedOpinions
    .filter((record) => isWithinThirtyDays(record.publishedAt))
    .map(
      (record): AgentOpinionRecord => ({
        careerFamilyId: record.careerFamilyId,
        evidenceType: record.evidenceType,
        topics: record.topics,
        sentiment: record.sentiment,
        signals: record.keySignals,
        engagementScore: record.engagementScore,
        publishedAt: record.publishedAt,
        dedupeKey: record.dedupeKey,
        sourceUrl: record.sourceUrl,
      }),
    );

  const mergedJobs = [
    ...rawJobs,
    ...input.normalizedJobs.map((record) => toRawJobPosting(record)),
  ];
  const baseCareersPayload = buildCareersPayload(mergedJobs, sampleFamilies);
  const careers = {
    ...baseCareersPayload,
    careers: await Promise.all(
      baseCareersPayload.careers.map(async (career) => {
        const opinionRecords = opinionRecordsForSummary.filter(
          (record) => record.careerFamilyId === career.careerFamilyId,
        );

        const opinionSignals = toOpinionSignalSnapshot(opinionRecords);
        const analyzerInput = {
          marketSummary: {
            careerFamilyId: career.careerFamilyId,
            careerFamilyName: career.careerFamilyName,
            trendIndex: career.summary.trendIndex,
            trendChangePct: career.summary.trendChangePct,
            dedupedJobCount: career.summary.dedupedJobCount,
            salaryChangePct: career.summary.salaryChangePct,
            sampleSize: career.summary.sampleSize,
            confidence: career.summary.confidence,
          },
          opinionRecords,
          adjacentCareerFamilies: career.adjacentCareerFamilies,
        } satisfies Parameters<typeof buildCareerInsights>[0];
        const selectedInsights = await resolveCareerInsights(
          analyzerInput,
          options,
        );
        const agentInsights: CareerAgentInsight = {
          summaryWindow: "30d",
          marketSummary: selectedInsights.marketSummary,
          opinionSummary: selectedInsights.opinionSummary,
          riskFlags: selectedInsights.riskFlags,
          transitionHints: selectedInsights.transitionHints,
          confidenceExplanation: selectedInsights.confidenceExplanation,
        };

        return {
          ...career,
          opinionSignals,
          agentInsights,
        };
      }),
    ),
  };

  const methodology = buildMethodologyPayload(mergedJobs);
  methodology.notes = [
    ...methodology.notes,
    "Imported source categories currently include Boss-style job records plus Xiaohongshu-style opinion posts and comments.",
    `A fixed snapshot date of ${SNAPSHOT_DATE} is used to assign deterministic 7d, 30d, and 90d windows.`,
    "Opinion signals remain detail-only context and do not change homepage trend ranking in V1.",
    options.analyzerMode === "llm"
      ? "Agent insights are generated by a structured LLM workflow with deterministic fallback support."
      : "Agent insights are generated offline as deterministic structured summaries rather than live model calls.",
    "Opinion and insight sections share the 30d summary window and downgrade to insufficient evidence when sample size is too low.",
  ];

  return {
    normalizedJobs: input.normalizedJobs,
    normalizedOpinions: input.normalizedOpinions,
    homepage7d: buildHomepagePayload(mergedJobs, sampleFamilies, "7d"),
    homepage30d: buildHomepagePayload(mergedJobs, sampleFamilies, "30d"),
    homepage90d: buildHomepagePayload(mergedJobs, sampleFamilies, "90d"),
    careers,
    methodology,
  };
}

export async function generateReferenceArtifacts(): Promise<ReferenceArtifacts> {
  const normalizedImportedJobs = normalizeImportedBossJobs(importedBossJobs);
  const importedOpinionPosts = await loadRuntimeImportedXiaohongshuPosts();
  const importedOpinionComments = await loadRuntimeImportedXiaohongshuComments();
  const normalizedOpinionRecords = normalizeImportedXiaohongshuPosts(importedOpinionPosts);
  const normalizedCommentRecords = normalizeImportedXiaohongshuComments(
    importedOpinionComments,
  );

  return buildReferenceArtifactsFromNormalized({
    normalizedJobs: normalizedImportedJobs,
    normalizedOpinions: [...normalizedOpinionRecords, ...normalizedCommentRecords],
  });
}

export async function writeReferenceArtifactsToDirectory(
  outputDir: string,
  artifacts: ReferenceArtifacts,
) {
  await mkdir(outputDir, { recursive: true });

  await Promise.all([
    writeFile(
      path.join(outputDir, "homepage.7d.json"),
      JSON.stringify(artifacts.homepage7d, null, 2) + "\n",
      "utf8",
    ),
    writeFile(
      path.join(outputDir, "homepage.30d.json"),
      JSON.stringify(artifacts.homepage30d, null, 2) + "\n",
      "utf8",
    ),
    writeFile(
      path.join(outputDir, "homepage.90d.json"),
      JSON.stringify(artifacts.homepage90d, null, 2) + "\n",
      "utf8",
    ),
    writeFile(
      path.join(outputDir, "careers.json"),
      JSON.stringify(artifacts.careers, null, 2) + "\n",
      "utf8",
    ),
    writeFile(
      path.join(outputDir, "methodology.json"),
      JSON.stringify(artifacts.methodology, null, 2) + "\n",
      "utf8",
    ),
  ]);
}
