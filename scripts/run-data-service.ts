import path from "node:path";

import { startDataService } from "../packages/data-service/src/index.ts";
import { loadLocalEnvFiles } from "../packages/data-service/src/env.ts";

loadLocalEnvFiles();

async function main() {
  const port = Number(process.env.CAREER_TRENDS_API_PORT ?? "3010");
  const dbPath = process.env.CAREER_TRENDS_DB_PATH
    ? path.resolve(process.env.CAREER_TRENDS_DB_PATH)
    : path.resolve("tmp/career-trends.sqlite");

  const service = await startDataService({
    dbPath,
    port,
  });

  process.on("SIGINT", async () => {
    await service.close();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await service.close();
    process.exit(0);
  });

  console.log(`Career data service listening on http://127.0.0.1:${port}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
