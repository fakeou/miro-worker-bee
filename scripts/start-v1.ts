import { spawn } from "node:child_process";

import { loadLocalEnvFiles } from "../packages/data-service/src/env.ts";

loadLocalEnvFiles();

function startProcess(command: string, args: string[]) {
  return spawn(command, args, {
    stdio: "inherit",
    shell: true,
  });
}

const api = startProcess("pnpm", ["dev:api"]);
const web = startProcess("pnpm", ["dev:web"]);

function shutdown() {
  api.kill("SIGINT");
  web.kill("SIGINT");
}

process.on("SIGINT", () => {
  shutdown();
  process.exit(0);
});

process.on("SIGTERM", () => {
  shutdown();
  process.exit(0);
});
