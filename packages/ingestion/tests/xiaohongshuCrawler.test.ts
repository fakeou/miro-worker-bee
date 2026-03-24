import { describe, expect, it } from "vitest";

import {
  buildXiaohongshuCommentRuntimeOutputPath,
  buildXiaohongshuRuntimeOutputPath,
  buildXiaohongshuSearchUrl,
  collectIncrementalXiaohongshuCards,
  mergeIncrementalXiaohongshuCommentRecords,
  mergeIncrementalXiaohongshuRecords,
  resolveXiaohongshuPublishedAt,
  toImportedXiaohongshuPostRecord,
} from "../src/xiaohongshuCrawler";
import {
  mergeImportedXiaohongshuComments,
  mergeImportedXiaohongshuPosts,
} from "../src/runtimeSources";

describe("xiaohongshu crawler helpers", () => {
  it("builds the encoded search-result url for a keyword", () => {
    expect(buildXiaohongshuSearchUrl("前端工程师")).toBe(
      "https://www.xiaohongshu.com/search_result?keyword=%E5%89%8D%E7%AB%AF%E5%B7%A5%E7%A8%8B%E5%B8%88&type=51",
    );
  });

  it("builds a deterministic runtime output path from the career slug", () => {
    expect(buildXiaohongshuRuntimeOutputPath("frontend-engineer")).toBe(
      "packages/ingestion/runtime-data/xiaohongshu.frontend-engineer.json",
    );
  });

  it("builds a deterministic comment runtime output path from the career slug", () => {
    expect(buildXiaohongshuCommentRuntimeOutputPath("frontend-engineer")).toBe(
      "packages/ingestion/runtime-data/xiaohongshu-comments.frontend-engineer.json",
    );
  });

  it("maps a crawled card into an imported xiaohongshu record", () => {
    const result = toImportedXiaohongshuPostRecord(
      {
        url: "https://www.xiaohongshu.com/explore/680be4d3000000002300b4ef?xsec_token=abc",
        title: "前端工程师现在更看重 React 性能优化",
        content:
          "前端工程师现在更看重 React 性能优化、设计系统和 AI 辅助编码能力。",
        publishedAtLabel: "03-15",
        likes: 128,
        comments: 12,
        saves: 44,
      },
      "2026-03-23T08:00:00.000Z",
      0,
    );

    expect(result).toEqual({
      source: "xiaohongshu",
      sourcePostId: "680be4d3000000002300b4ef",
      title: "前端工程师现在更看重 React 性能优化",
      content:
        "前端工程师现在更看重 React 性能优化、设计系统和 AI 辅助编码能力。",
      publishedAt: "2026-03-15T00:00:00.000Z",
      engagement: {
        likes: 128,
        comments: 12,
        saves: 44,
      },
      sourceUrl:
        "https://www.xiaohongshu.com/explore/680be4d3000000002300b4ef?xsec_token=abc",
    });
  });

  it("parses month-day labels into a stable publishedAt timestamp", () => {
    expect(
      resolveXiaohongshuPublishedAt(
        {
          url: "https://www.xiaohongshu.com/explore/680be4d3000000002300b4ef",
          title: "前端岗位观察",
          content: "",
          publishedAtLabel: "03-15",
          likes: 0,
          comments: 0,
          saves: 0,
        },
        "2026-03-23T12:24:19.336Z",
      ),
    ).toBe("2026-03-15T00:00:00.000Z");
  });

  it("falls back to the capture day start when the card has no date label", () => {
    expect(
      resolveXiaohongshuPublishedAt(
        {
          url: "https://www.xiaohongshu.com/explore/680be4d3000000002300b4ef",
          title: "前端岗位观察",
          content: "",
          likes: 0,
          comments: 0,
          saves: 0,
        },
        "2026-03-23T12:24:19.336Z",
      ),
    ).toBe("2026-03-23T00:00:00.000Z");
  });

  it("prefers runtime records when sourcePostId collides with seeded fixtures", () => {
    const merged = mergeImportedXiaohongshuPosts(
      [
        {
          source: "xiaohongshu",
          sourcePostId: "seed-1",
          title: "seed title",
          content: "seed content",
          publishedAt: "2026-03-01T00:00:00.000Z",
          engagement: {
            likes: 1,
            comments: 2,
            saves: 3,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/seed-1",
        },
      ],
      [
        {
          source: "xiaohongshu",
          sourcePostId: "seed-1",
          title: "runtime title",
          content: "runtime content",
          publishedAt: "2026-03-23T00:00:00.000Z",
          engagement: {
            likes: 4,
            comments: 5,
            saves: 6,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/runtime-1",
        },
      ],
    );

    expect(merged).toEqual([
      {
        source: "xiaohongshu",
        sourcePostId: "seed-1",
        title: "runtime title",
        content: "runtime content",
        publishedAt: "2026-03-23T00:00:00.000Z",
        engagement: {
          likes: 4,
          comments: 5,
          saves: 6,
        },
        sourceUrl: "https://www.xiaohongshu.com/explore/runtime-1",
      },
    ]);
  });

  it("prefers runtime comments when sourceCommentId collides with seeded fixtures", () => {
    const merged = mergeImportedXiaohongshuComments(
      [
        {
          source: "xiaohongshu-comment",
          sourceCommentId: "comment-1",
          sourcePostId: "seed-post",
          postTitle: "seed title",
          content: "seed content",
          publishedAt: "2026-03-01T00:00:00.000Z",
          engagement: {
            likes: 1,
            replies: 0,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/seed-post#comment-1",
        },
      ],
      [
        {
          source: "xiaohongshu-comment",
          sourceCommentId: "comment-1",
          sourcePostId: "runtime-post",
          postTitle: "runtime title",
          content: "runtime content",
          publishedAt: "2026-03-23T00:00:00.000Z",
          engagement: {
            likes: 4,
            replies: 2,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/runtime-post#comment-1",
        },
      ],
    );

    expect(merged).toEqual([
      expect.objectContaining({
        sourceCommentId: "comment-1",
        sourcePostId: "runtime-post",
        content: "runtime content",
      }),
    ]);
  });

  it("stops incremental collection after consecutive known posts appear", () => {
    const result = collectIncrementalXiaohongshuCards(
      [
        {
          url: "https://www.xiaohongshu.com/explore/new-1",
          title: "新帖子",
          content: "新帖子",
          likes: 3,
          comments: 0,
          saves: 0,
        },
        {
          url: "https://www.xiaohongshu.com/explore/known-1",
          title: "旧帖子1",
          content: "旧帖子1",
          likes: 1,
          comments: 0,
          saves: 0,
        },
        {
          url: "https://www.xiaohongshu.com/explore/known-2",
          title: "旧帖子2",
          content: "旧帖子2",
          likes: 1,
          comments: 0,
          saves: 0,
        },
        {
          url: "https://www.xiaohongshu.com/explore/known-3",
          title: "旧帖子3",
          content: "旧帖子3",
          likes: 1,
          comments: 0,
          saves: 0,
        },
      ],
      new Set(["known-1", "known-2", "known-3"]),
      3,
    );

    expect(result).toEqual({
      nextCards: [
        expect.objectContaining({
          url: "https://www.xiaohongshu.com/explore/new-1",
        }),
      ],
      shouldStop: true,
    });
  });

  it("merges incremental runtime records without dropping previously crawled posts", () => {
    const merged = mergeIncrementalXiaohongshuRecords(
      [
        {
          source: "xiaohongshu",
          sourcePostId: "known-1",
          title: "旧帖子1",
          content: "旧帖子1",
          publishedAt: "2026-03-20T00:00:00.000Z",
          engagement: {
            likes: 1,
            comments: 0,
            saves: 0,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/known-1",
        },
      ],
      [
        {
          source: "xiaohongshu",
          sourcePostId: "new-1",
          title: "新帖子1",
          content: "新帖子1",
          publishedAt: "2026-03-24T00:00:00.000Z",
          engagement: {
            likes: 10,
            comments: 1,
            saves: 2,
          },
          sourceUrl: "https://www.xiaohongshu.com/explore/new-1",
        },
      ],
    );

    expect(merged).toEqual([
      expect.objectContaining({
        sourcePostId: "new-1",
      }),
      expect.objectContaining({
        sourcePostId: "known-1",
      }),
    ]);
  });

  it("merges incremental runtime comments without dropping previously crawled comments", () => {
    const merged = mergeIncrementalXiaohongshuCommentRecords(
      [
        {
          source: "xiaohongshu-comment",
          sourceCommentId: "known-comment-1",
          sourcePostId: "known-post-1",
          postTitle: "旧帖子",
          content: "旧评论",
          publishedAt: "2026-03-20T00:00:00.000Z",
          engagement: {
            likes: 1,
            replies: 0,
          },
          sourceUrl:
            "https://www.xiaohongshu.com/explore/known-post-1#known-comment-1",
        },
      ],
      [
        {
          source: "xiaohongshu-comment",
          sourceCommentId: "new-comment-1",
          sourcePostId: "new-post-1",
          postTitle: "新帖子",
          content: "新评论",
          publishedAt: "2026-03-24T00:00:00.000Z",
          engagement: {
            likes: 8,
            replies: 1,
          },
          sourceUrl:
            "https://www.xiaohongshu.com/explore/new-post-1#new-comment-1",
        },
      ],
    );

    expect(merged).toEqual([
      expect.objectContaining({
        sourceCommentId: "new-comment-1",
      }),
      expect.objectContaining({
        sourceCommentId: "known-comment-1",
      }),
    ]);
  });
});
