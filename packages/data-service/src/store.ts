import { DatabaseSync } from "node:sqlite";

import type {
  CareersPayload,
  HomepagePayload,
  MethodologyPayload,
} from "../../core/src/index.ts";
import type {
  NormalizedImportedBossJobRecord,
  NormalizedImportedOpinionRecord,
} from "../../ingestion/src/index.ts";

import type { ReferenceArtifacts } from "./artifacts";
import type {
  IncrementalSyncStats,
  NormalizationCacheEntry,
  RawSourceRecord,
} from "./types";

export type ArtifactName =
  | "homepage.7d"
  | "homepage.30d"
  | "homepage.90d"
  | "careers"
  | "methodology";

export type ArtifactPayloadMap = {
  "homepage.7d": HomepagePayload;
  "homepage.30d": HomepagePayload;
  "homepage.90d": HomepagePayload;
  careers: CareersPayload;
  methodology: MethodologyPayload;
};

export interface DatasetStatus {
  hasData: boolean;
  latestSuccessfulSyncAt: string | null;
  latestAttemptedSyncAt: string | null;
  latestErrorMessage: string | null;
  latestSyncStats: IncrementalSyncStats | null;
}

export interface IncrementalSyncResult {
  rawJobSourceRecords: RawSourceRecord[];
  rawOpinionSourceRecords: RawSourceRecord[];
  rawCommentSourceRecords: RawSourceRecord[];
  jobNormalizationCacheEntries: NormalizationCacheEntry[];
  opinionNormalizationCacheEntries: NormalizationCacheEntry[];
  commentNormalizationCacheEntries: NormalizationCacheEntry[];
  normalizedJobs: NormalizedImportedBossJobRecord[];
  normalizedOpinions: NormalizedImportedOpinionRecord[];
  artifacts: ReferenceArtifacts;
  stats: IncrementalSyncStats;
}

function serializeJson(value: unknown) {
  return JSON.stringify(value);
}

function parseJson<T>(value: string | null) {
  if (!value) {
    return null;
  }

  return JSON.parse(value) as T;
}

function getTableColumns(db: DatabaseSync, tableName: string) {
  return db
    .prepare(`PRAGMA table_info(${tableName})`)
    .all() as Array<{ name: string }>;
}

function ensureColumn(
  db: DatabaseSync,
  tableName: string,
  columnName: string,
  definition: string,
) {
  const columns = getTableColumns(db, tableName);

  if (!columns.some((column) => column.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

export function createDataStore(dbPath: string) {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS sync_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,
      error_message TEXT
    );

    CREATE TABLE IF NOT EXISTS normalized_job_records (
      dedupe_key TEXT PRIMARY KEY,
      source_record_id TEXT NOT NULL,
      sync_run_id INTEGER NOT NULL,
      career_family_id TEXT NOT NULL,
      canonical_title TEXT NOT NULL,
      company TEXT NOT NULL,
      location_normalized TEXT NOT NULL,
      salary_min INTEGER,
      salary_max INTEGER,
      posted_at TEXT NOT NULL,
      window TEXT NOT NULL,
      skills_json TEXT NOT NULL,
      source_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS normalized_opinion_records (
      dedupe_key TEXT PRIMARY KEY,
      source_record_id TEXT NOT NULL,
      sync_run_id INTEGER NOT NULL,
      evidence_type TEXT NOT NULL DEFAULT 'post',
      career_family_id TEXT NOT NULL,
      topics_json TEXT NOT NULL,
      sentiment TEXT NOT NULL,
      key_signals_json TEXT NOT NULL,
      sample_evidence TEXT NOT NULL,
      engagement_score INTEGER NOT NULL,
      published_at TEXT NOT NULL,
      source_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS raw_job_source_records (
      source_record_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS raw_opinion_source_records (
      source_record_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS raw_comment_source_records (
      source_record_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS job_normalization_cache (
      source_record_id TEXT PRIMARY KEY,
      content_hash TEXT NOT NULL,
      normalized_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opinion_normalization_cache (
      source_record_id TEXT PRIMARY KEY,
      content_hash TEXT NOT NULL,
      normalized_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS comment_normalization_cache (
      source_record_id TEXT PRIMARY KEY,
      content_hash TEXT NOT NULL,
      normalized_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS artifacts (
      name TEXT PRIMARY KEY,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );
  `);

  ensureColumn(db, "sync_runs", "stats_json", "TEXT");
  ensureColumn(
    db,
    "normalized_opinion_records",
    "evidence_type",
    "TEXT NOT NULL DEFAULT 'post'",
  );

  const insertSyncRun = db.prepare(`
    INSERT INTO sync_runs (started_at, status)
    VALUES (?, 'running')
  `);
  const markSyncRunSuccess = db.prepare(`
    UPDATE sync_runs
    SET status = 'success', finished_at = ?, error_message = NULL, stats_json = ?
    WHERE id = ?
  `);
  const markSyncRunFailure = db.prepare(`
    UPDATE sync_runs
    SET status = 'error', finished_at = ?, error_message = ?, stats_json = NULL
    WHERE id = ?
  `);
  const clearJobRecords = db.prepare("DELETE FROM normalized_job_records");
  const clearOpinionRecords = db.prepare("DELETE FROM normalized_opinion_records");
  const insertJobRecord = db.prepare(`
    INSERT INTO normalized_job_records (
      dedupe_key,
      source_record_id,
      sync_run_id,
      career_family_id,
      canonical_title,
      company,
      location_normalized,
      salary_min,
      salary_max,
      posted_at,
      window,
      skills_json,
      source_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOpinionRecord = db.prepare(`
    INSERT INTO normalized_opinion_records (
      dedupe_key,
      source_record_id,
      sync_run_id,
      evidence_type,
      career_family_id,
      topics_json,
      sentiment,
      key_signals_json,
      sample_evidence,
      engagement_score,
      published_at,
      source_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const upsertArtifact = db.prepare(`
    INSERT INTO artifacts (name, updated_at, payload_json)
    VALUES (?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      updated_at = excluded.updated_at,
      payload_json = excluded.payload_json
  `);
  const upsertRawJobSourceRecord = db.prepare(`
    INSERT INTO raw_job_source_records (
      source_record_id,
      source,
      content_hash,
      raw_json,
      last_seen_at
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      source = excluded.source,
      content_hash = excluded.content_hash,
      raw_json = excluded.raw_json,
      last_seen_at = excluded.last_seen_at
  `);
  const upsertRawOpinionSourceRecord = db.prepare(`
    INSERT INTO raw_opinion_source_records (
      source_record_id,
      source,
      content_hash,
      raw_json,
      last_seen_at
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      source = excluded.source,
      content_hash = excluded.content_hash,
      raw_json = excluded.raw_json,
      last_seen_at = excluded.last_seen_at
  `);
  const upsertRawCommentSourceRecord = db.prepare(`
    INSERT INTO raw_comment_source_records (
      source_record_id,
      source,
      content_hash,
      raw_json,
      last_seen_at
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      source = excluded.source,
      content_hash = excluded.content_hash,
      raw_json = excluded.raw_json,
      last_seen_at = excluded.last_seen_at
  `);
  const upsertJobNormalizationCacheStatement = db.prepare(`
    INSERT INTO job_normalization_cache (
      source_record_id,
      content_hash,
      normalized_json,
      updated_at
    ) VALUES (?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      content_hash = excluded.content_hash,
      normalized_json = excluded.normalized_json,
      updated_at = excluded.updated_at
  `);
  const upsertOpinionNormalizationCacheStatement = db.prepare(`
    INSERT INTO opinion_normalization_cache (
      source_record_id,
      content_hash,
      normalized_json,
      updated_at
    ) VALUES (?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      content_hash = excluded.content_hash,
      normalized_json = excluded.normalized_json,
      updated_at = excluded.updated_at
  `);
  const upsertCommentNormalizationCacheStatement = db.prepare(`
    INSERT INTO comment_normalization_cache (
      source_record_id,
      content_hash,
      normalized_json,
      updated_at
    ) VALUES (?, ?, ?, ?)
    ON CONFLICT(source_record_id) DO UPDATE SET
      content_hash = excluded.content_hash,
      normalized_json = excluded.normalized_json,
      updated_at = excluded.updated_at
  `);
  const getRawJobSourceRecordStatement = db.prepare(`
    SELECT source_record_id, source, content_hash, raw_json, last_seen_at
    FROM raw_job_source_records
    WHERE source_record_id = ?
  `);
  const getRawOpinionSourceRecordStatement = db.prepare(`
    SELECT source_record_id, source, content_hash, raw_json, last_seen_at
    FROM raw_opinion_source_records
    WHERE source_record_id = ?
  `);
  const getRawCommentSourceRecordStatement = db.prepare(`
    SELECT source_record_id, source, content_hash, raw_json, last_seen_at
    FROM raw_comment_source_records
    WHERE source_record_id = ?
  `);
  const getJobNormalizationCacheStatement = db.prepare(`
    SELECT source_record_id, content_hash, normalized_json, updated_at
    FROM job_normalization_cache
    WHERE source_record_id = ?
  `);
  const getOpinionNormalizationCacheStatement = db.prepare(`
    SELECT source_record_id, content_hash, normalized_json, updated_at
    FROM opinion_normalization_cache
    WHERE source_record_id = ?
  `);
  const getCommentNormalizationCacheStatement = db.prepare(`
    SELECT source_record_id, content_hash, normalized_json, updated_at
    FROM comment_normalization_cache
    WHERE source_record_id = ?
  `);
  const getArtifactStatement = db.prepare(`
    SELECT updated_at, payload_json
    FROM artifacts
    WHERE name = ?
  `);
  const getDatasetStatusStatement = db.prepare(`
    SELECT
      EXISTS(SELECT 1 FROM artifacts LIMIT 1) AS has_data,
      (
        SELECT finished_at
        FROM sync_runs
        WHERE status = 'success'
        ORDER BY id DESC
        LIMIT 1
      ) AS latest_successful_sync_at,
      (
        SELECT started_at
        FROM sync_runs
        ORDER BY id DESC
        LIMIT 1
      ) AS latest_attempted_sync_at,
      (
        SELECT error_message
        FROM sync_runs
        ORDER BY id DESC
        LIMIT 1
      ) AS latest_error_message,
      (
        SELECT stats_json
        FROM sync_runs
        ORDER BY id DESC
        LIMIT 1
      ) AS latest_sync_stats
  `);

  function beginSyncRun() {
    const startedAt = new Date().toISOString();
    const result = insertSyncRun.run(startedAt);

    return {
      id: Number(result.lastInsertRowid),
      startedAt,
    };
  }

  function completeSyncRun(syncRunId: number, stats: IncrementalSyncStats) {
    markSyncRunSuccess.run(
      new Date().toISOString(),
      serializeJson(stats),
      syncRunId,
    );
  }

  function failSyncRun(syncRunId: number, errorMessage: string) {
    markSyncRunFailure.run(new Date().toISOString(), errorMessage, syncRunId);
  }

  function upsertRawJobSourceRecords(records: RawSourceRecord[]) {
    for (const record of records) {
      upsertRawJobSourceRecord.run(
        record.sourceRecordId,
        record.source,
        record.contentHash,
        record.rawJson,
        record.lastSeenAt,
      );
    }
  }

  function upsertRawOpinionSourceRecords(records: RawSourceRecord[]) {
    for (const record of records) {
      upsertRawOpinionSourceRecord.run(
        record.sourceRecordId,
        record.source,
        record.contentHash,
        record.rawJson,
        record.lastSeenAt,
      );
    }
  }

  function upsertRawCommentSourceRecords(records: RawSourceRecord[]) {
    for (const record of records) {
      upsertRawCommentSourceRecord.run(
        record.sourceRecordId,
        record.source,
        record.contentHash,
        record.rawJson,
        record.lastSeenAt,
      );
    }
  }

  function upsertJobNormalizationCache(entries: NormalizationCacheEntry[]) {
    for (const entry of entries) {
      upsertJobNormalizationCacheStatement.run(
        entry.sourceRecordId,
        entry.contentHash,
        entry.normalizedJson,
        entry.updatedAt,
      );
    }
  }

  function upsertOpinionNormalizationCache(entries: NormalizationCacheEntry[]) {
    for (const entry of entries) {
      upsertOpinionNormalizationCacheStatement.run(
        entry.sourceRecordId,
        entry.contentHash,
        entry.normalizedJson,
        entry.updatedAt,
      );
    }
  }

  function upsertCommentNormalizationCache(entries: NormalizationCacheEntry[]) {
    for (const entry of entries) {
      upsertCommentNormalizationCacheStatement.run(
        entry.sourceRecordId,
        entry.contentHash,
        entry.normalizedJson,
        entry.updatedAt,
      );
    }
  }

  function replaceNormalizedJobRecords(
    syncRunId: number,
    records: NormalizedImportedBossJobRecord[],
  ) {
    clearJobRecords.run();

    for (const record of records) {
      insertJobRecord.run(
        record.dedupeKey,
        record.sourceRecordId,
        syncRunId,
        record.careerFamilyId,
        record.canonicalTitle,
        record.company,
        record.locationNormalized,
        record.salaryMin,
        record.salaryMax,
        record.postedAt,
        record.window,
        serializeJson(record.skills),
        record.sourceUrl,
      );
    }
  }

  function replaceNormalizedOpinionRecords(
    syncRunId: number,
    records: NormalizedImportedOpinionRecord[],
  ) {
    clearOpinionRecords.run();

    for (const record of records) {
      insertOpinionRecord.run(
        record.dedupeKey,
        record.sourceRecordId,
        syncRunId,
        record.evidenceType,
        record.careerFamilyId,
        serializeJson(record.topics),
        record.sentiment,
        serializeJson(record.keySignals),
        record.sampleEvidence,
        record.engagementScore,
        record.publishedAt,
        record.sourceUrl,
      );
    }
  }

  function saveArtifacts(artifacts: ReferenceArtifacts) {
    const updatedAt = new Date().toISOString();

    upsertArtifact.run("homepage.7d", updatedAt, serializeJson(artifacts.homepage7d));
    upsertArtifact.run("homepage.30d", updatedAt, serializeJson(artifacts.homepage30d));
    upsertArtifact.run("homepage.90d", updatedAt, serializeJson(artifacts.homepage90d));
    upsertArtifact.run("careers", updatedAt, serializeJson(artifacts.careers));
    upsertArtifact.run("methodology", updatedAt, serializeJson(artifacts.methodology));
  }

  function saveIncrementalSyncResult(result: IncrementalSyncResult) {
    const syncRun = beginSyncRun();

    db.exec("BEGIN");

    try {
      upsertRawJobSourceRecords(result.rawJobSourceRecords);
      upsertRawOpinionSourceRecords(result.rawOpinionSourceRecords);
      upsertRawCommentSourceRecords(result.rawCommentSourceRecords);
      upsertJobNormalizationCache(result.jobNormalizationCacheEntries);
      upsertOpinionNormalizationCache(result.opinionNormalizationCacheEntries);
      upsertCommentNormalizationCache(result.commentNormalizationCacheEntries);
      replaceNormalizedJobRecords(syncRun.id, result.normalizedJobs);
      replaceNormalizedOpinionRecords(syncRun.id, result.normalizedOpinions);
      saveArtifacts(result.artifacts);
      completeSyncRun(syncRun.id, result.stats);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      failSyncRun(
        syncRun.id,
        error instanceof Error ? error.message : "Unknown sync failure",
      );
      throw error;
    }
  }

  function saveSnapshot(artifacts: ReferenceArtifacts) {
    saveIncrementalSyncResult({
      rawJobSourceRecords: [],
      rawOpinionSourceRecords: [],
      rawCommentSourceRecords: [],
      jobNormalizationCacheEntries: [],
      opinionNormalizationCacheEntries: [],
      commentNormalizationCacheEntries: [],
      normalizedJobs: artifacts.normalizedJobs,
      normalizedOpinions: artifacts.normalizedOpinions,
      artifacts,
      stats: {
        jobSourceCount: artifacts.normalizedJobs.length,
        opinionSourceCount: artifacts.normalizedOpinions.length,
        commentSourceCount: 0,
        jobCacheHits: 0,
        jobCacheMisses: artifacts.normalizedJobs.length,
        opinionCacheHits: 0,
        opinionCacheMisses: artifacts.normalizedOpinions.length,
        commentCacheHits: 0,
        commentCacheMisses: 0,
      },
    });
  }

  function getRawJobSourceRecord(sourceRecordId: string) {
    const row = getRawJobSourceRecordStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          source: string;
          content_hash: string;
          raw_json: string;
          last_seen_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      source: row.source,
      contentHash: row.content_hash,
      rawJson: row.raw_json,
      lastSeenAt: row.last_seen_at,
    } satisfies RawSourceRecord;
  }

  function getRawOpinionSourceRecord(sourceRecordId: string) {
    const row = getRawOpinionSourceRecordStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          source: string;
          content_hash: string;
          raw_json: string;
          last_seen_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      source: row.source,
      contentHash: row.content_hash,
      rawJson: row.raw_json,
      lastSeenAt: row.last_seen_at,
    } satisfies RawSourceRecord;
  }

  function getRawCommentSourceRecord(sourceRecordId: string) {
    const row = getRawCommentSourceRecordStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          source: string;
          content_hash: string;
          raw_json: string;
          last_seen_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      source: row.source,
      contentHash: row.content_hash,
      rawJson: row.raw_json,
      lastSeenAt: row.last_seen_at,
    } satisfies RawSourceRecord;
  }

  function getJobNormalizationCache(sourceRecordId: string) {
    const row = getJobNormalizationCacheStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          content_hash: string;
          normalized_json: string;
          updated_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      contentHash: row.content_hash,
      normalizedJson: row.normalized_json,
      updatedAt: row.updated_at,
    } satisfies NormalizationCacheEntry;
  }

  function getOpinionNormalizationCache(sourceRecordId: string) {
    const row = getOpinionNormalizationCacheStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          content_hash: string;
          normalized_json: string;
          updated_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      contentHash: row.content_hash,
      normalizedJson: row.normalized_json,
      updatedAt: row.updated_at,
    } satisfies NormalizationCacheEntry;
  }

  function getCommentNormalizationCache(sourceRecordId: string) {
    const row = getCommentNormalizationCacheStatement.get(sourceRecordId) as
      | {
          source_record_id: string;
          content_hash: string;
          normalized_json: string;
          updated_at: string;
        }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      sourceRecordId: row.source_record_id,
      contentHash: row.content_hash,
      normalizedJson: row.normalized_json,
      updatedAt: row.updated_at,
    } satisfies NormalizationCacheEntry;
  }

  function getArtifact<Name extends ArtifactName>(name: Name) {
    const row = getArtifactStatement.get(name) as
      | { updated_at: string; payload_json: string }
      | undefined;

    if (!row) {
      return null;
    }

    return {
      updatedAt: row.updated_at,
      payload: parseJson<ArtifactPayloadMap[Name]>(row.payload_json),
    };
  }

  function getDatasetStatus(): DatasetStatus {
    const row = getDatasetStatusStatement.get() as {
      has_data: number;
      latest_successful_sync_at: string | null;
      latest_attempted_sync_at: string | null;
      latest_error_message: string | null;
      latest_sync_stats: string | null;
    };

    return {
      hasData: Boolean(row.has_data),
      latestSuccessfulSyncAt: row.latest_successful_sync_at,
      latestAttemptedSyncAt: row.latest_attempted_sync_at,
      latestErrorMessage: row.latest_error_message,
      latestSyncStats: parseJson<IncrementalSyncStats>(row.latest_sync_stats),
    };
  }

  return {
    db,
    upsertRawJobSourceRecords,
    upsertRawOpinionSourceRecords,
    upsertRawCommentSourceRecords,
    upsertJobNormalizationCache,
    upsertOpinionNormalizationCache,
    upsertCommentNormalizationCache,
    getRawJobSourceRecord,
    getRawOpinionSourceRecord,
    getRawCommentSourceRecord,
    getJobNormalizationCache,
    getOpinionNormalizationCache,
    getCommentNormalizationCache,
    saveIncrementalSyncResult,
    saveSnapshot,
    getArtifact,
    getDatasetStatus,
    close() {
      db.close();
    },
  };
}
