import {
  buildIncrementalSyncResult,
  createDataStore,
} from "../packages/data-service/src/index.ts";
import { loadLocalEnvFiles } from "../packages/data-service/src/env.ts";

loadLocalEnvFiles();

async function main() {
  const dbPath = process.env.CAREER_TRENDS_DB_PATH ?? "tmp/career-trends.sqlite";
  const store = createDataStore(dbPath);

  try {
    const result = await buildIncrementalSyncResult(store);
    store.saveIncrementalSyncResult(result);
    console.log(`Synced dataset into ${dbPath}`);
    console.log(JSON.stringify(result.stats, null, 2));
  } finally {
    store.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
