import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium, type BrowserContext, type Page } from "playwright";

import {
  buildXiaohongshuCommentRuntimeOutputPath,
  buildXiaohongshuRuntimeOutputPath,
  buildXiaohongshuSearchUrl,
  collectIncrementalXiaohongshuCards,
  extractXiaohongshuSourcePostId,
  mergeIncrementalXiaohongshuCommentRecords,
  mergeIncrementalXiaohongshuRecords,
  toImportedXiaohongshuPostRecord,
  type CrawledXiaohongshuCard,
} from "../../ingestion/src/index.ts";
import type {
  ImportedXiaohongshuCommentRecord,
  ImportedXiaohongshuPostRecord,
} from "../../ingestion/src/types";

import type { CrawlerSourceConfig, CrawlerWorkerConfig } from "./config";
import type { CrawlerRunSuccess } from "./worker";

async function extractCards(
  page: Page,
  limit: number,
): Promise<CrawledXiaohongshuCard[]> {
  return await page.evaluate(
    (maxItems) => {
      const parseMetric = (value: string) => {
        const normalized = value.trim().replace(/\s+/g, "");

        if (!normalized) {
          return 0;
        }

        const wanMatch = normalized.match(/^(\d+(?:\.\d+)?)万$/);

        if (wanMatch) {
          return Math.round(Number(wanMatch[1]) * 10000);
        }

        const numeric = Number(normalized.replace(/[^\d.]/g, ""));
        return Number.isFinite(numeric) ? Math.round(numeric) : 0;
      };

      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("section.note-item"),
      );
      const results: CrawledXiaohongshuCard[] = [];
      const seen = new Set<string>();

      for (const card of cards) {
        const primaryLink = card.querySelector<HTMLAnchorElement>(
          'a[href*="/explore/"]',
        );
        const href = primaryLink?.href;

        if (!href || seen.has(href)) {
          continue;
        }

        seen.add(href);
        const titleCandidate =
          card.querySelector<HTMLElement>(".title span")?.textContent?.trim() ??
          card.querySelector<HTMLElement>(".title")?.textContent?.trim() ??
          primaryLink?.textContent?.trim() ??
          "";

        if (!titleCandidate) {
          continue;
        }

        results.push({
          url: href,
          title: titleCandidate,
          content: titleCandidate,
          publishedAtLabel:
            card.querySelector<HTMLElement>(".time")?.textContent?.trim() ||
            undefined,
          likes: parseMetric(
            card.querySelector<HTMLElement>(".count")?.textContent?.trim() ?? "",
          ),
          comments: 0,
          saves: 0,
        });

        if (results.length >= maxItems) {
          break;
        }
      }

      return results;
    },
    limit,
  );
}

async function collectCards(page: Page, limit: number) {
  const cards: CrawledXiaohongshuCard[] = [];
  const seen = new Set<string>();

  for (let attempt = 0; attempt < 3 && cards.length < limit; attempt += 1) {
    if (attempt > 0) {
      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1800);
    }

    const nextBatch = await extractCards(page, limit * 2);

    for (const card of nextBatch) {
      if (seen.has(card.url)) {
        continue;
      }

      seen.add(card.url);
      cards.push(card);

      if (cards.length >= limit) {
        break;
      }
    }
  }

  return cards.slice(0, limit);
}

async function loadExistingRuntimeRecords(outputPath: string) {
  try {
    const content = await readFile(outputPath, "utf8");
    return JSON.parse(content) as ImportedXiaohongshuPostRecord[];
  } catch {
    return [];
  }
}

async function loadExistingRuntimeComments(outputPath: string) {
  try {
    const content = await readFile(outputPath, "utf8");
    return JSON.parse(content) as ImportedXiaohongshuCommentRecord[];
  } catch {
    return [];
  }
}

async function collectIncrementalCards(
  page: Page,
  limit: number,
  knownSourcePostIds: Set<string>,
) {
  const cards: CrawledXiaohongshuCard[] = [];
  const seen = new Set<string>();

  for (let attempt = 0; attempt < 3 && cards.length < limit; attempt += 1) {
    if (attempt > 0) {
      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(1800);
    }

    const nextBatch = await extractCards(page, limit * 2);
    const incremental = collectIncrementalXiaohongshuCards(
      nextBatch,
      knownSourcePostIds,
    );

    for (const card of incremental.nextCards) {
      if (seen.has(card.url)) {
        continue;
      }

      const sourcePostId = extractXiaohongshuSourcePostId(card.url, cards.length);
      seen.add(card.url);
      knownSourcePostIds.add(sourcePostId);
      cards.push(card);

      if (cards.length >= limit) {
        break;
      }
    }

    if (incremental.shouldStop) {
      break;
    }
  }

  return cards.slice(0, limit);
}

function buildBrowserLaunchOptions(config: CrawlerWorkerConfig) {
  return {
    channel: config.auth.browserChannel,
    executablePath: config.auth.executablePath,
    headless: config.auth.headless,
  };
}

interface ManagedBrowserContext {
  context: BrowserContext;
  close(): Promise<void>;
}

async function createContext(config: CrawlerWorkerConfig): Promise<ManagedBrowserContext> {
  const launchOptions = buildBrowserLaunchOptions(config);

  if (config.auth.usePersistentContext && config.auth.userDataDir) {
    const context = await chromium.launchPersistentContext(
      config.auth.userDataDir,
      launchOptions,
    );

    return {
      context,
      async close() {
        await context.close();
      },
    };
  }

  const browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({
    storageState: config.auth.storageStatePath ?? undefined,
  });

  return {
    context,
    async close() {
      await context.close();
      await browser.close();
    },
  };
}

async function prepareSearchPage(page: Page, keyword: string) {
  page.setDefaultTimeout(15000);

  await page.goto(buildXiaohongshuSearchUrl(keyword), {
    waitUntil: "commit",
    timeout: 45000,
  });
  await page.waitForTimeout(2200);

  const isBlocked = await page.locator("text=安全限制").isVisible().catch(() => false);

  if (isBlocked) {
    throw new Error(
      "Xiaohongshu blocked this execution environment with a risk-control page. Re-run on your trusted local network.",
    );
  }

  await page.waitForFunction(
    () => document.querySelectorAll("section.note-item").length > 0,
    undefined,
    { timeout: 15000 },
  );
}

async function prepareDetailPage(page: Page, url: string) {
  await page.goto(url, {
    waitUntil: "commit",
    timeout: 45000,
  });
  await page.waitForTimeout(2200);

  const isBlocked = await page.locator("text=安全限制").isVisible().catch(() => false);

  if (isBlocked) {
    throw new Error(
      "Xiaohongshu blocked this execution environment with a risk-control page. Re-run on your trusted local network.",
    );
  }
}

interface CrawledXiaohongshuComment {
  commentId: string;
  content: string;
  likes: number;
  replies: number;
}

async function extractCommentsFromDetailPage(page: Page, limit: number) {
  return await page.evaluate((maxItems) => {
    const selectors = [
      '[class*="comment-item"]',
      '[class*="commentItem"]',
      '[class*="CommentItem"]',
      '[class*="comment"]',
    ];
    const candidates = selectors.flatMap((selector) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)),
    );
    const unique = new Map<string, CrawledXiaohongshuComment>();

    for (const [index, node] of candidates.entries()) {
      const text = node.textContent?.replace(/\s+/g, " ").trim() ?? "";

      if (!text || text.length < 5 || text.length > 140) {
        continue;
      }

      const idCandidate =
        node.getAttribute("data-rid") ??
        node.getAttribute("data-id") ??
        node.id ??
        `comment-${index + 1}`;

      if (!unique.has(idCandidate)) {
        unique.set(idCandidate, {
          commentId: idCandidate,
          content: text,
          likes: 0,
          replies: 0,
        });
      }

      if (unique.size >= maxItems) {
        break;
      }
    }

    return [...unique.values()];
  }, limit);
}

function normalizeCapturedComment(
  sourcePostId: string,
  postTitle: string,
  sourceUrl: string,
  capturedAt: string,
  comment: CrawledXiaohongshuComment,
  fallbackIndex: number,
): ImportedXiaohongshuCommentRecord {
  const normalizedCommentId = comment.commentId.trim() || `comment-${fallbackIndex + 1}`;

  return {
    source: "xiaohongshu-comment",
    sourceCommentId: `${sourcePostId}-${normalizedCommentId}`,
    sourcePostId,
    postTitle,
    content: comment.content.trim(),
    publishedAt: capturedAt,
    engagement: {
      likes: comment.likes,
      replies: comment.replies,
    },
    sourceUrl: `${sourceUrl}#${normalizedCommentId}`,
  };
}

async function crawlCommentsForPosts(
  context: BrowserContext,
  posts: ImportedXiaohongshuPostRecord[],
) {
  const detailPage = await context.newPage();
  const commentRecords: ImportedXiaohongshuCommentRecord[] = [];
  const sampledPosts = posts.slice(0, 3);

  try {
    for (const post of sampledPosts) {
      await prepareDetailPage(detailPage, post.sourceUrl);
      const capturedAt = new Date().toISOString();
      const comments = await extractCommentsFromDetailPage(detailPage, 8);

      comments.forEach((comment, index) => {
        commentRecords.push(
          normalizeCapturedComment(
            post.sourcePostId,
            post.title,
            post.sourceUrl,
            capturedAt,
            comment,
            index,
          ),
        );
      });
    }
  } finally {
    await detailPage.close();
  }

  return commentRecords;
}

export async function crawlXiaohongshuSource(
  source: CrawlerSourceConfig,
  config: CrawlerWorkerConfig,
): Promise<CrawlerRunSuccess> {
  const managedContext = await createContext(config);
  const page = await managedContext.context.newPage();

  try {
    await prepareSearchPage(page, source.keyword);

    const outputPath = buildXiaohongshuRuntimeOutputPath(source.careerSlug);
    const existingRecords = await loadExistingRuntimeRecords(outputPath);
    const knownSourcePostIds = new Set(
      existingRecords.map((record) => record.sourcePostId),
    );
    const crawledCards =
      knownSourcePostIds.size === 0
        ? await collectCards(page, source.limit)
        : await collectIncrementalCards(page, source.limit, knownSourcePostIds);
    const capturedAt = new Date().toISOString();
    const nextRecords = crawledCards.map((card, index) =>
      toImportedXiaohongshuPostRecord(card, capturedAt, index),
    );
    const records = mergeIncrementalXiaohongshuRecords(existingRecords, nextRecords);
    const commentOutputPath = buildXiaohongshuCommentRuntimeOutputPath(
      source.careerSlug,
    );
    const existingComments = await loadExistingRuntimeComments(commentOutputPath);
    const nextComments = await crawlCommentsForPosts(
      managedContext.context,
      nextRecords,
    );
    const comments = mergeIncrementalXiaohongshuCommentRecords(
      existingComments,
      nextComments,
    );

    await mkdir(path.dirname(outputPath), { recursive: true });
    await Promise.all([
      writeFile(outputPath, JSON.stringify(records, null, 2) + "\n", "utf8"),
      writeFile(
        commentOutputPath,
        JSON.stringify(comments, null, 2) + "\n",
        "utf8",
      ),
    ]);

    return {
      sourceId: source.sourceId,
      status: "success",
      fetchedCount: nextRecords.length,
      commentFetchedCount: nextComments.length,
      outputPath,
      commentOutputPath,
    };
  } finally {
    await managedContext.close();
  }
}
