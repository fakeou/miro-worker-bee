import { describe, expect, it } from "vitest";

import {
  resolveCrawlerAuthConfig,
  resolveCrawlerWorkerConfig,
} from "../src/config";

describe("crawler worker config", () => {
  it("defaults to Linux-friendly headless chromium config", () => {
    const result = resolveCrawlerAuthConfig({});

    expect(result).toEqual({
      storageStatePath: null,
      userDataDir: null,
      headless: true,
      browserChannel: undefined,
      executablePath: undefined,
      usePersistentContext: false,
      hasAuth: false,
    });
  });

  it("switches to persistent context when a user data dir is provided", () => {
    const result = resolveCrawlerAuthConfig({
      userDataDir: "/tmp/xhs-user-data",
      headless: false,
    });

    expect(result).toEqual(
      expect.objectContaining({
        userDataDir: "/tmp/xhs-user-data",
        headless: false,
        usePersistentContext: true,
        hasAuth: true,
      }),
    );
  });

  it("builds a single-source worker config from xiaohongshu env-style input", () => {
    const result = resolveCrawlerWorkerConfig({
      sources: [
        {
          sourceId: "xhs-frontend",
          platform: "xiaohongshu",
          keyword: "前端工程师",
          careerSlug: "frontend-engineer",
          limit: 5,
        },
      ],
      auth: {
        storageStatePath: "/tmp/xhs-storage.json",
      },
    });

    expect(result).toEqual(
      expect.objectContaining({
        once: true,
        auth: expect.objectContaining({
          storageStatePath: "/tmp/xhs-storage.json",
          hasAuth: true,
        }),
        sources: [
          expect.objectContaining({
            sourceId: "xhs-frontend",
            platform: "xiaohongshu",
          }),
        ],
      }),
    );
  });
});
