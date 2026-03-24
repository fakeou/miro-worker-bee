import path from "node:path";

import type {
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
} from "./types";

export interface CrawledXiaohongshuCard {
  url: string;
  title: string;
  content: string;
  publishedAtLabel?: string;
  likes: number;
  comments: number;
  saves: number;
}

export const XIAOHONGSHU_RUNTIME_DIR =
  "packages/ingestion/runtime-data";

export function buildXiaohongshuSearchUrl(keyword: string) {
  return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}&type=51`;
}

export function buildXiaohongshuRuntimeOutputPath(careerSlug: string) {
  return path.join(
    XIAOHONGSHU_RUNTIME_DIR,
    `xiaohongshu.${careerSlug}.json`,
  );
}

export function buildXiaohongshuCommentRuntimeOutputPath(careerSlug: string) {
  return path.join(
    XIAOHONGSHU_RUNTIME_DIR,
    `xiaohongshu-comments.${careerSlug}.json`,
  );
}

export function extractXiaohongshuSourcePostId(
  url: string,
  fallbackIndex: number,
) {
  const match = url.match(/\/explore\/([^/?#]+)/i);

  return match?.[1] ?? `manual-crawl-${fallbackIndex + 1}`;
}

export function collectIncrementalXiaohongshuCards(
  cards: CrawledXiaohongshuCard[],
  knownSourcePostIds: Set<string>,
  staleStopThreshold = 3,
) {
  const nextCards: CrawledXiaohongshuCard[] = [];
  let consecutiveKnownPosts = 0;

  for (const [index, card] of cards.entries()) {
    const sourcePostId = extractXiaohongshuSourcePostId(card.url, index);

    if (knownSourcePostIds.has(sourcePostId)) {
      consecutiveKnownPosts += 1;

      if (consecutiveKnownPosts >= staleStopThreshold) {
        return {
          nextCards,
          shouldStop: true,
        };
      }

      continue;
    }

    consecutiveKnownPosts = 0;
    nextCards.push(card);
  }

  return {
    nextCards,
    shouldStop: false,
  };
}

export function mergeIncrementalXiaohongshuRecords(
  existingRecords: ImportedXiaohongshuPostRecord[],
  nextRecords: ImportedXiaohongshuPostRecord[],
) {
  const mergedById = new Map<string, ImportedXiaohongshuPostRecord>();

  for (const record of nextRecords) {
    mergedById.set(record.sourcePostId, record);
  }

  for (const record of existingRecords) {
    if (!mergedById.has(record.sourcePostId)) {
      mergedById.set(record.sourcePostId, record);
    }
  }

  return [...mergedById.values()];
}

export function mergeIncrementalXiaohongshuCommentRecords(
  existingRecords: ImportedXiaohongshuCommentRecord[],
  nextRecords: ImportedXiaohongshuCommentRecord[],
) {
  const mergedById = new Map<string, ImportedXiaohongshuCommentRecord>();

  for (const record of nextRecords) {
    mergedById.set(record.sourceCommentId, record);
  }

  for (const record of existingRecords) {
    if (!mergedById.has(record.sourceCommentId)) {
      mergedById.set(record.sourceCommentId, record);
    }
  }

  return [...mergedById.values()];
}

function toUtcDayStart(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).toISOString();
}

function normalizeCaptureDayStart(capturedAt: string) {
  const captured = new Date(capturedAt);

  return toUtcDayStart(
    captured.getUTCFullYear(),
    captured.getUTCMonth() + 1,
    captured.getUTCDate(),
  );
}

export function resolveXiaohongshuPublishedAt(
  card: Pick<CrawledXiaohongshuCard, "publishedAtLabel">,
  capturedAt: string,
) {
  const label = card.publishedAtLabel?.trim();

  if (!label) {
    return normalizeCaptureDayStart(capturedAt);
  }

  const captured = new Date(capturedAt);
  const dayStartMs = Date.UTC(
    captured.getUTCFullYear(),
    captured.getUTCMonth(),
    captured.getUTCDate(),
  );

  if (label === "今天") {
    return normalizeCaptureDayStart(capturedAt);
  }

  if (label === "昨天") {
    return new Date(dayStartMs - 24 * 60 * 60 * 1000).toISOString();
  }

  const dayOffsetMatch = label.match(/^(\d+)天前$/);

  if (dayOffsetMatch) {
    return new Date(dayStartMs - Number(dayOffsetMatch[1]) * 24 * 60 * 60 * 1000).toISOString();
  }

  const monthDayMatch = label.match(/^(\d{2})-(\d{2})$/);

  if (monthDayMatch) {
    const [, monthText, dayText] = monthDayMatch;
    const month = Number(monthText);
    const day = Number(dayText);
    let year = captured.getUTCFullYear();
    let candidateMs = Date.UTC(year, month - 1, day);

    if (candidateMs > dayStartMs) {
      year -= 1;
      candidateMs = Date.UTC(year, month - 1, day);
    }

    return new Date(candidateMs).toISOString();
  }

  return normalizeCaptureDayStart(capturedAt);
}

export function toImportedXiaohongshuPostRecord(
  card: CrawledXiaohongshuCard,
  capturedAt: string,
  fallbackIndex: number,
): ImportedXiaohongshuPostRecord {
  return {
    source: "xiaohongshu",
    sourcePostId: extractXiaohongshuSourcePostId(card.url, fallbackIndex),
    title: card.title.trim(),
    content: card.content.trim(),
    publishedAt: resolveXiaohongshuPublishedAt(card, capturedAt),
    engagement: {
      likes: card.likes,
      comments: card.comments,
      saves: card.saves,
    },
    sourceUrl: card.url,
  };
}
