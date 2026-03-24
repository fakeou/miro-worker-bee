import { createHash } from "node:crypto";

import {
  importedBossJobs,
  loadRuntimeImportedXiaohongshuComments,
  loadRuntimeImportedXiaohongshuPosts,
  normalizeImportedBossJobs,
  normalizeImportedXiaohongshuComments,
  normalizeImportedXiaohongshuPosts,
  type ImportedBossJobRecord,
  type ImportedXiaohongshuCommentRecord,
  type ImportedXiaohongshuPostRecord,
  type NormalizedImportedBossJobRecord,
  type NormalizedImportedOpinionRecord,
} from "../../ingestion/src/index.ts";

import {
  buildReferenceArtifactsFromNormalized,
  buildReferenceArtifactsFromNormalizedWithAnalyzer,
  type ReferenceArtifacts,
} from "./artifacts";
import { resolveLlmAnalyzerConfig } from "../../llm-analysis/src/index.ts";
import type { IncrementalSyncResult } from "./store";
import type {
  ImportedSourceSnapshot,
  IncrementalSyncStats,
  NormalizationCacheEntry,
  RawSourceRecord,
} from "./types";

interface CacheLookup {
  getJobNormalizationCache(sourceRecordId: string): NormalizationCacheEntry | null;
  getOpinionNormalizationCache(sourceRecordId: string): NormalizationCacheEntry | null;
  getCommentNormalizationCache(sourceRecordId: string): NormalizationCacheEntry | null;
}

function hashRecord(record: unknown) {
  return createHash("sha256").update(JSON.stringify(record)).digest("hex");
}

function sourceRecordIdForJob(record: ImportedBossJobRecord) {
  return `${record.source}:${record.sourceJobId}`;
}

function sourceRecordIdForOpinion(record: ImportedXiaohongshuPostRecord) {
  return `${record.source}:${record.sourcePostId}`;
}

function sourceRecordIdForComment(record: ImportedXiaohongshuCommentRecord) {
  return `${record.source}:${record.sourceCommentId}`;
}

function toRawSourceRecord(
  sourceRecordId: string,
  source: string,
  record: unknown,
  lastSeenAt: string,
): RawSourceRecord {
  return {
    sourceRecordId,
    source,
    contentHash: hashRecord(record),
    rawJson: JSON.stringify(record),
    lastSeenAt,
  };
}

function parseCachedNormalizedRecords<T>(entry: NormalizationCacheEntry) {
  return JSON.parse(entry.normalizedJson) as T[];
}

function parseCachedOpinionRecords(
  entry: NormalizationCacheEntry,
  fallbackEvidenceType: NormalizedImportedOpinionRecord["evidenceType"],
) {
  const records = parseCachedNormalizedRecords<
    Partial<NormalizedImportedOpinionRecord>
  >(entry);
  const needsUpgrade = records.some((record) => !record.evidenceType);

  return {
    needsUpgrade,
    records: records.map((record) => ({
      ...record,
      evidenceType: record.evidenceType ?? fallbackEvidenceType,
    })) as NormalizedImportedOpinionRecord[],
  };
}

async function normalizeJobsIncrementally(
  store: CacheLookup,
  importedBossRecords: ImportedBossJobRecord[],
  lastSeenAt: string,
) {
  const rawJobSourceRecords: RawSourceRecord[] = [];
  const jobNormalizationCacheEntries: NormalizationCacheEntry[] = [];
  const normalizedJobs: NormalizedImportedBossJobRecord[] = [];
  let jobCacheHits = 0;
  let jobCacheMisses = 0;

  for (const record of importedBossRecords) {
    const sourceRecordId = sourceRecordIdForJob(record);
    const rawRecord = toRawSourceRecord(sourceRecordId, record.source, record, lastSeenAt);
    rawJobSourceRecords.push(rawRecord);

    const cached = store.getJobNormalizationCache(sourceRecordId);

    if (cached && cached.contentHash === rawRecord.contentHash) {
      normalizedJobs.push(
        ...parseCachedNormalizedRecords<NormalizedImportedBossJobRecord>(cached),
      );
      jobCacheHits += 1;
      continue;
    }

    const normalized = normalizeImportedBossJobs([record]);
    normalizedJobs.push(...normalized);
    jobNormalizationCacheEntries.push({
      sourceRecordId,
      contentHash: rawRecord.contentHash,
      normalizedJson: JSON.stringify(normalized),
      updatedAt: lastSeenAt,
    });
    jobCacheMisses += 1;
  }

  return {
    rawJobSourceRecords,
    jobNormalizationCacheEntries,
    normalizedJobs,
    jobCacheHits,
    jobCacheMisses,
  };
}

async function normalizeOpinionsIncrementally(
  store: CacheLookup,
  importedOpinionRecords: ImportedXiaohongshuPostRecord[],
  lastSeenAt: string,
) {
  const rawOpinionSourceRecords: RawSourceRecord[] = [];
  const opinionNormalizationCacheEntries: NormalizationCacheEntry[] = [];
  const normalizedOpinions: NormalizedImportedOpinionRecord[] = [];
  let opinionCacheHits = 0;
  let opinionCacheMisses = 0;

  for (const record of importedOpinionRecords) {
    const sourceRecordId = sourceRecordIdForOpinion(record);
    const rawRecord = toRawSourceRecord(
      sourceRecordId,
      record.source,
      record,
      lastSeenAt,
    );
    rawOpinionSourceRecords.push(rawRecord);

    const cached = store.getOpinionNormalizationCache(sourceRecordId);

    if (cached && cached.contentHash === rawRecord.contentHash) {
      const parsed = parseCachedOpinionRecords(cached, "post");
      normalizedOpinions.push(...parsed.records);

      if (parsed.needsUpgrade) {
        opinionNormalizationCacheEntries.push({
          sourceRecordId,
          contentHash: rawRecord.contentHash,
          normalizedJson: JSON.stringify(parsed.records),
          updatedAt: lastSeenAt,
        });
        opinionCacheMisses += 1;
      } else {
        opinionCacheHits += 1;
      }

      continue;
    }

    const normalized = normalizeImportedXiaohongshuPosts([record]);
    normalizedOpinions.push(...normalized);
    opinionNormalizationCacheEntries.push({
      sourceRecordId,
      contentHash: rawRecord.contentHash,
      normalizedJson: JSON.stringify(normalized),
      updatedAt: lastSeenAt,
    });
    opinionCacheMisses += 1;
  }

  return {
    rawOpinionSourceRecords,
    opinionNormalizationCacheEntries,
    normalizedOpinions,
    opinionCacheHits,
    opinionCacheMisses,
  };
}

async function normalizeCommentsIncrementally(
  store: CacheLookup,
  importedCommentRecords: ImportedXiaohongshuCommentRecord[],
  lastSeenAt: string,
) {
  const rawCommentSourceRecords: RawSourceRecord[] = [];
  const commentNormalizationCacheEntries: NormalizationCacheEntry[] = [];
  const normalizedOpinions: NormalizedImportedOpinionRecord[] = [];
  let commentCacheHits = 0;
  let commentCacheMisses = 0;

  for (const record of importedCommentRecords) {
    const sourceRecordId = sourceRecordIdForComment(record);
    const rawRecord = toRawSourceRecord(
      sourceRecordId,
      record.source,
      record,
      lastSeenAt,
    );
    rawCommentSourceRecords.push(rawRecord);

    const cached = store.getCommentNormalizationCache(sourceRecordId);

    if (cached && cached.contentHash === rawRecord.contentHash) {
      const parsed = parseCachedOpinionRecords(cached, "comment");
      normalizedOpinions.push(...parsed.records);

      if (parsed.needsUpgrade) {
        commentNormalizationCacheEntries.push({
          sourceRecordId,
          contentHash: rawRecord.contentHash,
          normalizedJson: JSON.stringify(parsed.records),
          updatedAt: lastSeenAt,
        });
        commentCacheMisses += 1;
      } else {
        commentCacheHits += 1;
      }

      continue;
    }

    const normalized = normalizeImportedXiaohongshuComments([record]);
    normalizedOpinions.push(...normalized);
    commentNormalizationCacheEntries.push({
      sourceRecordId,
      contentHash: rawRecord.contentHash,
      normalizedJson: JSON.stringify(normalized),
      updatedAt: lastSeenAt,
    });
    commentCacheMisses += 1;
  }

  return {
    rawCommentSourceRecords,
    commentNormalizationCacheEntries,
    normalizedOpinions,
    commentCacheHits,
    commentCacheMisses,
  };
}

export async function loadImportedSourceSnapshot(): Promise<ImportedSourceSnapshot> {
  return {
    importedBossRecords: importedBossJobs,
    importedOpinionRecords: await loadRuntimeImportedXiaohongshuPosts(),
    importedCommentRecords: await loadRuntimeImportedXiaohongshuComments(),
  };
}

function buildStats(
  snapshot: ImportedSourceSnapshot,
  counts: {
    jobCacheHits: number;
    jobCacheMisses: number;
    opinionCacheHits: number;
    opinionCacheMisses: number;
    commentCacheHits: number;
    commentCacheMisses: number;
  },
): IncrementalSyncStats {
  return {
    jobSourceCount: snapshot.importedBossRecords.length,
    opinionSourceCount: snapshot.importedOpinionRecords.length,
    commentSourceCount: snapshot.importedCommentRecords.length,
    jobCacheHits: counts.jobCacheHits,
    jobCacheMisses: counts.jobCacheMisses,
    opinionCacheHits: counts.opinionCacheHits,
    opinionCacheMisses: counts.opinionCacheMisses,
    commentCacheHits: counts.commentCacheHits,
    commentCacheMisses: counts.commentCacheMisses,
  };
}

export async function buildIncrementalSyncResult(
  store: CacheLookup,
  snapshot?: ImportedSourceSnapshot,
): Promise<IncrementalSyncResult> {
  const importedSnapshot = snapshot ?? (await loadImportedSourceSnapshot());
  const lastSeenAt = new Date().toISOString();

  const jobResult = await normalizeJobsIncrementally(
    store,
    importedSnapshot.importedBossRecords,
    lastSeenAt,
  );
  const opinionResult = await normalizeOpinionsIncrementally(
    store,
    importedSnapshot.importedOpinionRecords,
    lastSeenAt,
  );
  const commentResult = await normalizeCommentsIncrementally(
    store,
    importedSnapshot.importedCommentRecords,
    lastSeenAt,
  );
  const analyzerConfig = resolveLlmAnalyzerConfig(process.env);
  const artifacts: ReferenceArtifacts = analyzerConfig.enabled
    ? await buildReferenceArtifactsFromNormalizedWithAnalyzer(
        {
          normalizedJobs: jobResult.normalizedJobs,
          normalizedOpinions: [
            ...opinionResult.normalizedOpinions,
            ...commentResult.normalizedOpinions,
          ],
        },
        {
          analyzerMode: "llm",
        },
      )
    : buildReferenceArtifactsFromNormalized({
        normalizedJobs: jobResult.normalizedJobs,
        normalizedOpinions: [
          ...opinionResult.normalizedOpinions,
          ...commentResult.normalizedOpinions,
        ],
      });
  const stats = buildStats(importedSnapshot, {
    jobCacheHits: jobResult.jobCacheHits,
    jobCacheMisses: jobResult.jobCacheMisses,
    opinionCacheHits: opinionResult.opinionCacheHits,
    opinionCacheMisses: opinionResult.opinionCacheMisses,
    commentCacheHits: commentResult.commentCacheHits,
    commentCacheMisses: commentResult.commentCacheMisses,
  });

  return {
    rawJobSourceRecords: jobResult.rawJobSourceRecords,
    rawOpinionSourceRecords: opinionResult.rawOpinionSourceRecords,
    rawCommentSourceRecords: commentResult.rawCommentSourceRecords,
    jobNormalizationCacheEntries: jobResult.jobNormalizationCacheEntries,
    opinionNormalizationCacheEntries: opinionResult.opinionNormalizationCacheEntries,
    commentNormalizationCacheEntries: commentResult.commentNormalizationCacheEntries,
    normalizedJobs: jobResult.normalizedJobs,
    normalizedOpinions: [
      ...opinionResult.normalizedOpinions,
      ...commentResult.normalizedOpinions,
    ],
    artifacts,
    stats,
  };
}
