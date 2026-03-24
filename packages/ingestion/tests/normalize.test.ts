import { describe, expect, it } from "vitest";
import {
  importedBossJobs,
  importedXiaohongshuComments,
  importedXiaohongshuPosts,
  normalizeImportedBossJobs,
  normalizeImportedXiaohongshuComments,
  normalizeImportedXiaohongshuPosts,
  SNAPSHOT_DATE,
} from "../src/index";

describe("imported source fixtures", () => {
  it("expose deterministic boss and xiaohongshu records", () => {
    expect(SNAPSHOT_DATE).toBe("2026-03-23T00:00:00.000Z");
    expect(importedBossJobs.length).toBeGreaterThan(0);
    expect(importedXiaohongshuPosts.length).toBeGreaterThan(0);
    expect(importedXiaohongshuComments.length).toBeGreaterThan(0);
    expect(importedBossJobs[0]?.sourceJobId).toBeTruthy();
    expect(importedXiaohongshuPosts[0]?.sourcePostId).toBeTruthy();
    expect(importedXiaohongshuComments[0]?.sourceCommentId).toBeTruthy();
  });
});

describe("normalizeImportedBossJobs", () => {
  it("maps imported boss records into market-friendly records with inclusive windows", () => {
    const normalized = normalizeImportedBossJobs(importedBossJobs);

    expect(normalized.length).toBeGreaterThan(importedBossJobs.length);
    expect(normalized).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceRecordId: expect.any(String),
          careerFamilyId: "frontend-engineer",
          canonicalTitle: expect.any(String),
          company: expect.any(String),
          locationNormalized: expect.any(String),
          salaryMin: expect.any(Number),
          salaryMax: expect.any(Number),
          postedAt: expect.any(String),
          window: "7d",
          dedupeKey: expect.any(String),
        }),
        expect.objectContaining({
          careerFamilyId: "frontend-engineer",
          window: "30d",
        }),
        expect.objectContaining({
          careerFamilyId: "frontend-engineer",
          window: "90d",
        }),
        expect.objectContaining({
          careerFamilyId: "product-manager",
        }),
        expect.objectContaining({
          careerFamilyId: "customer-success",
        }),
      ]),
    );
  });
});

describe("normalizeImportedXiaohongshuPosts", () => {
  it("maps imported xiaohongshu posts into opinion records with topics, sentiment, and evidence", () => {
    const normalized = normalizeImportedXiaohongshuPosts(importedXiaohongshuPosts);

    expect(normalized).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceRecordId: expect.any(String),
          careerFamilyId: "frontend-engineer",
          topics: expect.arrayContaining(["frontend", "interview"]),
          sentiment: "mixed",
          keySignals: expect.arrayContaining([expect.stringContaining("React")]),
          sampleEvidence: expect.stringContaining("React"),
        }),
        expect.objectContaining({
          careerFamilyId: "product-manager",
          topics: expect.arrayContaining(["product", "roadmap"]),
        }),
        expect.objectContaining({
          careerFamilyId: "customer-success",
          sentiment: "cautious",
        }),
      ]),
    );
  });

  it("extracts useful topics and cautionary sentiment from chinese runtime-style posts", () => {
    const normalized = normalizeImportedXiaohongshuPosts([
      {
        source: "xiaohongshu",
        sourcePostId: "runtime-fe-1",
        title: "前端没了，大家如何面对？",
        content: "最近很多人讨论失业、转型和面试变难，前端岗位要求也更高了。",
        publishedAt: "2026-03-15T00:00:00.000Z",
        engagement: {
          likes: 32,
          comments: 6,
          saves: 5,
        },
        sourceUrl: "https://www.xiaohongshu.com/explore/runtime-fe-1",
      },
    ]);

    expect(normalized).toEqual([
      expect.objectContaining({
        careerFamilyId: "frontend-engineer",
        topics: expect.arrayContaining(["frontend", "interview", "transition"]),
        sentiment: "cautious",
        keySignals: expect.arrayContaining([
          expect.stringContaining("前端没了"),
        ]),
      }),
    ]);
  });

  it("cleans noisy card text before generating chinese key signals", () => {
    const normalized = normalizeImportedXiaohongshuPosts([
      {
        source: "xiaohongshu",
        sourcePostId: "runtime-fe-2",
        title: "3.12某自研前端开发一面斯是陋室03-14285",
        content: "3.12某自研前端开发一面斯是陋室03-14285",
        publishedAt: "2026-03-14T00:00:00.000Z",
        engagement: {
          likes: 285,
          comments: 0,
          saves: 0,
        },
        sourceUrl: "https://www.xiaohongshu.com/explore/runtime-fe-2",
      },
    ]);

    expect(normalized).toEqual([
      expect.objectContaining({
        careerFamilyId: "frontend-engineer",
        topics: expect.arrayContaining(["frontend", "interview"]),
        keySignals: ["3.12某自研前端开发一面"],
        sampleEvidence: "3.12某自研前端开发一面",
      }),
    ]);
  });
});

describe("normalizeImportedXiaohongshuComments", () => {
  it("maps imported xiaohongshu comments into opinion records with cautious urgency signals", () => {
    const normalized = normalizeImportedXiaohongshuComments([
      {
        source: "xiaohongshu-comment",
        sourceCommentId: "comment-fe-1",
        sourcePostId: "post-fe-1",
        postTitle: "前端工程师现在还有机会吗",
        content: "前端确实变难了，很多人都在劝退和转型。",
        publishedAt: "2026-03-18T00:00:00.000Z",
        engagement: {
          likes: 14,
          replies: 3,
        },
        sourceUrl: "https://www.xiaohongshu.com/explore/post-fe-1#comment-fe-1",
      },
    ]);

    expect(normalized).toEqual([
      expect.objectContaining({
        sourceRecordId: "xiaohongshu-comment:comment-fe-1",
        evidenceType: "comment",
        careerFamilyId: "frontend-engineer",
        topics: expect.arrayContaining(["frontend", "transition", "job-loss"]),
        sentiment: "cautious",
        keySignals: expect.arrayContaining([
          expect.stringContaining("劝退"),
        ]),
        sampleEvidence: expect.stringContaining("前端确实变难"),
      }),
    ]);
  });
});
