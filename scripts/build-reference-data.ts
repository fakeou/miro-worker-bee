import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildCareersPayload,
  buildHomepagePayload,
  buildMethodologyPayload,
  rawJobs,
  sampleFamilies,
} from "../packages/core/src/index.ts";

const outputDir = path.resolve("apps/web/public/data");

const writeJson = async (filename: string, payload: unknown): Promise<void> => {
  const filePath = path.join(outputDir, filename);
  await writeFile(filePath, JSON.stringify(payload, null, 2) + "\n", "utf8");
};

const main = async (): Promise<void> => {
  await mkdir(outputDir, { recursive: true });

  await Promise.all([
    writeJson("homepage.7d.json", buildHomepagePayload(rawJobs, sampleFamilies, "7d")),
    writeJson(
      "homepage.30d.json",
      buildHomepagePayload(rawJobs, sampleFamilies, "30d"),
    ),
    writeJson(
      "homepage.90d.json",
      buildHomepagePayload(rawJobs, sampleFamilies, "90d"),
    ),
    writeJson("careers.json", buildCareersPayload(rawJobs, sampleFamilies)),
    writeJson("methodology.json", buildMethodologyPayload(rawJobs)),
  ]);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
