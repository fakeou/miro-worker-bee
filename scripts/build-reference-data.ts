import path from "node:path";

import {
  generateReferenceArtifacts,
  writeReferenceArtifactsToDirectory,
} from "../packages/data-service/src/index.ts";

const outputDir = path.resolve("apps/web/public/data");

async function main() {
  const artifacts = await generateReferenceArtifacts();
  await writeReferenceArtifactsToDirectory(outputDir, artifacts);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
