import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "packages/core",
  "packages/ingestion",
  "packages/agent-analysis",
  "packages/llm-analysis",
  "packages/data-service",
  "packages/crawler-worker",
  "apps/web",
]);
