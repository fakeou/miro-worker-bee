import { describe, expect, it } from "vitest";

import { resolveCrawlerWorkerConfig } from "../src/config";
import { runCrawlerWorkerOnce } from "../src/worker";

describe("crawler worker", () => {
  it("runs configured xiaohongshu sources sequentially", async () => {
    const calls: string[] = [];
    const config = resolveCrawlerWorkerConfig({
      auth: {
        storageStatePath: "/tmp/xhs-storage.json",
      },
      sources: [
        {
          sourceId: "xhs-frontend",
          platform: "xiaohongshu",
          keyword: "前端工程师",
          careerSlug: "frontend-engineer",
          limit: 5,
        },
        {
          sourceId: "xhs-product",
          platform: "xiaohongshu",
          keyword: "产品经理",
          careerSlug: "product-manager",
          limit: 5,
        },
      ],
    });

    const result = await runCrawlerWorkerOnce(config, {
      crawlXiaohongshuSource: async (source) => {
        calls.push(source.sourceId);
        return {
          sourceId: source.sourceId,
          status: "success",
          fetchedCount: 2,
          commentFetchedCount: 3,
          outputPath: `packages/ingestion/runtime-data/${source.sourceId}.json`,
        };
      },
    });

    expect(calls).toEqual(["xhs-frontend", "xhs-product"]);
    expect(result.runs).toEqual([
      expect.objectContaining({
        sourceId: "xhs-frontend",
        status: "success",
        commentFetchedCount: 3,
      }),
      expect.objectContaining({
        sourceId: "xhs-product",
        status: "success",
        commentFetchedCount: 3,
      }),
    ]);
  });

  it("skips xiaohongshu sources when auth is missing", async () => {
    const config = resolveCrawlerWorkerConfig({
      auth: {},
      sources: [
        {
          sourceId: "xhs-frontend",
          platform: "xiaohongshu",
          keyword: "前端工程师",
          careerSlug: "frontend-engineer",
          limit: 5,
        },
      ],
    });

    const result = await runCrawlerWorkerOnce(config, {
      crawlXiaohongshuSource: async () => {
        throw new Error("should not be called");
      },
    });

    expect(result.runs).toEqual([
      expect.objectContaining({
        sourceId: "xhs-frontend",
        status: "skipped",
        reason: "auth_missing",
      }),
    ]);
  });
});
