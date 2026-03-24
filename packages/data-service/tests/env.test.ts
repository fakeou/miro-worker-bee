import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { loadLocalEnvFiles } from "../src/env";

const tempDirectories: string[] = [];

async function createTempDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "career-trends-env-"));
  tempDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  delete process.env.CAREER_TRENDS_ANALYZER_MODE;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_BASE_URL;
  delete process.env.OPENAI_MODEL;
  delete process.env.LLM_ANALYZER_MAX_OPINION_RECORDS;

  await Promise.all(
    tempDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe("loadLocalEnvFiles", () => {
  it("loads variables from a local .env file when present", async () => {
    const directory = await createTempDirectory();
    const envPath = path.join(directory, ".env.local");

    await writeFile(
      envPath,
      [
        "CAREER_TRENDS_ANALYZER_MODE=llm",
        "OPENAI_API_KEY=test-key",
        "OPENAI_BASE_URL=https://example.com/v1",
        "OPENAI_MODEL=gpt-5.2",
        "LLM_ANALYZER_MAX_OPINION_RECORDS=6",
      ].join("\n"),
    );

    loadLocalEnvFiles({
      cwd: directory,
    });

    expect(process.env.CAREER_TRENDS_ANALYZER_MODE).toBe("llm");
    expect(process.env.OPENAI_API_KEY).toBe("test-key");
    expect(process.env.OPENAI_BASE_URL).toBe("https://example.com/v1");
    expect(process.env.OPENAI_MODEL).toBe("gpt-5.2");
    expect(process.env.LLM_ANALYZER_MAX_OPINION_RECORDS).toBe("6");
  });
});
