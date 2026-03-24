import type {
  ImportedBossJobRecord,
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
} from "../../ingestion/src/index.ts";

export interface RawSourceRecord {
  sourceRecordId: string;
  source: string;
  contentHash: string;
  rawJson: string;
  lastSeenAt: string;
}

export interface NormalizationCacheEntry {
  sourceRecordId: string;
  contentHash: string;
  normalizedJson: string;
  updatedAt: string;
}

export interface IncrementalSyncStats {
  jobSourceCount: number;
  opinionSourceCount: number;
  commentSourceCount: number;
  jobCacheHits: number;
  jobCacheMisses: number;
  opinionCacheHits: number;
  opinionCacheMisses: number;
  commentCacheHits: number;
  commentCacheMisses: number;
}

export interface ImportedSourceSnapshot {
  importedBossRecords: ImportedBossJobRecord[];
  importedOpinionRecords: ImportedXiaohongshuPostRecord[];
  importedCommentRecords: ImportedXiaohongshuCommentRecord[];
}
