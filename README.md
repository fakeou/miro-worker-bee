# Miro Worker Bee

Open-source career trends infrastructure plus a reference web app. The current V1 scope now includes:

- Boss-style market samples
- Xiaohongshu-style opinion samples
- deterministic offline insight generation
- optional LangChain-based LLM insight generation
- SQLite persistence for normalized records and published artifacts
- a local API service that serves homepage, career-detail, and methodology payloads

It is still not a full live market feed, and it does not include resume analysis or personalized recommendations.

## Install

```bash
pnpm install
```

## Data Model

V1 stores synchronized data in local SQLite:

- database path: `tmp/career-trends.sqlite`
- raw job source records
- raw opinion source records
- normalized job cache
- normalized opinion cache
- materialized normalized market records
- materialized normalized opinion records
- published homepage/detail/methodology artifacts
- sync run metadata

The web app now reads from the local API service under `/api/*`, not directly from checked-in JSON files.

The layered pipeline is now:

1. raw source persistence
2. normalized cache reuse by content hash
3. published artifact rebuild

Insight analyzer modes:

- `rule` (default): deterministic local summaries
- `llm`: structured LLM workflow during sync when OpenAI credentials are configured

## Build Generated Data

Generate the reference payloads served by the web app:

```bash
pnpm build:data
```

This writes machine-readable files under `apps/web/public/data/`, including:

- `homepage.7d.json`
- `homepage.30d.json`
- `homepage.90d.json`
- `careers.json`
- `methodology.json`

The build pipeline now works in four deterministic stages:

1. `packages/ingestion` loads imported Boss-style and Xiaohongshu-style source fixtures
2. normalization maps imported records into career-family-friendly structures
3. `packages/agent-analysis` generates deterministic detail-page summaries
4. `packages/data-service` publishes static JSON for the web app

To enable the optional LLM analyzer during sync:

```bash
# edit .env.local
pnpm sync:data
```

Local scripts now auto-load `.env.local`, including:

- `pnpm sync:data`
- `pnpm dev:api`
- `pnpm dev:v1`
- `pnpm crawl:xhs`
- `pnpm crawl:worker`

Fill the generated repo-root `.env.local` with at least:

```bash
CAREER_TRENDS_ANALYZER_MODE=llm
OPENAI_API_KEY=...
OPENAI_BASE_URL=...
OPENAI_MODEL=gpt-5.2
OPENAI_WIRE_API=responses
pnpm sync:data
```

Optional overrides:

- `OPENAI_BASE_URL`
- `OPENAI_WIRE_API`
- `LLM_ANALYZER_MAX_OPINION_RECORDS`

`OPENAI_WIRE_API` supports:

- `responses`: for providers that implement OpenAI Responses API style endpoints
- `chat_completions`: for OpenAI-compatible providers that mainly expose `/chat/completions`

## Local Xiaohongshu Crawl

The repository now includes an experimental crawler worker for Xiaohongshu keyword sampling. It is designed to run with your own logged-in browser state, either locally or on a Linux server that only has headless browser access.

1. Generate a logged-in storage state on your own trusted local network:

```bash
pnpm login:xhs
```

This writes the login state to `./tmp/xhs-storage.json` after you finish logging in and close the Playwright codegen window.

2. Run a one-off crawl with exported storage state:

```bash
pnpm crawl:xhs -- --keyword 前端工程师 --career-slug frontend-engineer --limit 5 --storage-state ./tmp/xhs-storage.json --browser-channel chrome
```

This writes runtime import data to:

```text
packages/ingestion/runtime-data/xiaohongshu.frontend-engineer.json
```

Then regenerate app data:

```bash
pnpm build:data
```

The build automatically merges runtime Xiaohongshu imports with the checked-in seed records. If runtime crawl data is unavailable, the checked-in deterministic fixtures remain the fallback source.

### Linux Headless Deployment

For Linux servers, prefer the dedicated crawler worker instead of coupling crawl commands to the web or API process.

1. Export login state locally once:

```bash
pnpm login:xhs
```

2. Copy `tmp/xhs-storage.json` to the server, or mount a persistent browser user data dir.

3. Run the worker once:

```bash
XHS_STORAGE_STATE_PATH=./tmp/xhs-storage.json \
XHS_KEYWORD=前端工程师 \
XHS_CAREER_SLUG=frontend-engineer \
pnpm crawl:worker
```

4. Run the worker on a schedule:

```bash
XHS_STORAGE_STATE_PATH=./tmp/xhs-storage.json \
XHS_KEYWORD=前端工程师 \
XHS_CAREER_SLUG=frontend-engineer \
CRAWLER_INTERVAL_MINUTES=1440 \
pnpm crawl:worker
```

Supported auth modes:

- `XHS_STORAGE_STATE_PATH`: exported Playwright storage state JSON, best for server-side headless execution
- `XHS_USER_DATA_DIR`: persistent Chromium profile dir, useful when a server browser is occasionally remote-controlled for re-login

Supported browser overrides:

- `XHS_HEADLESS=0` to force headed mode
- `XHS_BROWSER_CHANNEL=chrome` to prefer system Chrome when available
- `XHS_EXECUTABLE_PATH=/path/to/chrome` for custom browser binaries

For multiple sources, provide a JSON config file:

```json
{
  "sources": [
    {
      "sourceId": "xhs-frontend",
      "platform": "xiaohongshu",
      "keyword": "前端工程师",
      "careerSlug": "frontend-engineer",
      "limit": 5
    },
    {
      "sourceId": "xhs-product",
      "platform": "xiaohongshu",
      "keyword": "产品经理",
      "careerSlug": "product-manager",
      "limit": 5
    }
  ],
  "auth": {
    "storageStatePath": "./tmp/xhs-storage.json"
  },
  "once": true
}
```

Then run:

```bash
pnpm crawl:worker -- --config ./tmp/crawler-config.json
```

The worker now also writes comment snapshots alongside post snapshots:

- `packages/ingestion/runtime-data/xiaohongshu.<career-slug>.json`
- `packages/ingestion/runtime-data/xiaohongshu-comments.<career-slug>.json`

For Linux deployment examples, see:

- `docs/deploy/crawler-worker.service.example`
- `docs/deploy/crawler-worker.cron.example`

## Sync And Run V1

One-off sync into SQLite:

```bash
pnpm sync:data
```

The sync command now prints cache statistics like:

- `jobCacheHits`
- `jobCacheMisses`
- `opinionCacheHits`
- `opinionCacheMisses`

Start only the local data API service:

```bash
pnpm dev:api
```

Start only the web app:

```bash
pnpm dev:web
```

Start both API service and web app together:

```bash
pnpm dev:v1
```

The app shell exposes:

- `/` for the market board homepage
- `/career/:careerId` for generated career detail views
- `/methodology` for metric definitions, source categories, update cadence, source boundaries, and limitations

The API service exposes:

- `/api/status`
- `/api/homepage/7d`
- `/api/homepage/30d`
- `/api/homepage/90d`
- `/api/careers`
- `/api/methodology`

Startup behavior:

1. the API service checks whether SQLite already contains published artifacts
2. if not, it starts an initial sync in the background
3. once data exists, the web app reads the latest stored dataset
4. the API service schedules a daily refresh while continuing to serve the latest successful dataset

`/api/status` now also includes the latest sync stats payload, so you can quickly inspect whether a refresh reused cached normalization output or reparsed source records.

## Run Tests

Run the full workspace test suite:

```bash
pnpm test
```

Run only the web app tests:

```bash
pnpm --filter @career-trends/web test
```

Type-check the web app:

```bash
npx tsc -p apps/web/tsconfig.json --noEmit
```

## Project Structure

```text
apps/
  web/                  React + Vite reference app
    public/data/        Generated JSON payloads served by the app
    src/components/     Homepage/detail presentation components
    src/lib/            JSON loaders and shared app utilities
    src/pages/          Route-level pages
    src/test/           Vitest + Testing Library coverage
packages/
  core/                 Reusable aggregation, fixtures, and payload builders
  ingestion/            Imported source fixtures and normalization rules
  agent-analysis/       Deterministic offline insight generation
  llm-analysis/         LangChain structured-output workflow for optional LLM insights
  data-service/         SQLite persistence, artifact generation, and local API helpers
  crawler-worker/       Headless crawl config, orchestration, and source adapters
scripts/
  build-reference-data.ts  Emits generated static payloads for the web app
  crawl-xiaohongshu.ts      One-off Xiaohongshu crawl entrypoint
  run-crawler-worker.ts     Scheduled crawler worker for Linux/local deployment
  sync-data.ts             Writes the current dataset into SQLite
  run-data-service.ts      Starts the local API service and scheduler
  start-v1.ts              Starts API service and web app together
docs/
  superpowers/          Design and implementation planning artifacts
```

## Methodology Snapshot

Trend scoring currently uses formula version `v1-weighted-deltas`:

- `trendIndex = jobDeltaPct * 0.7 + salaryDeltaPct * 0.3`
- `jobDeltaPct` compares current-window postings-per-day against the average postings-per-day across windows with postings
- `salaryDeltaPct` compares current-window median salary against the average median salary across windows with salary data
- `confidence` is `high` when `sampleSize >= 3`, `medium` when `sampleSize === 2`, otherwise `low`

The browser methodology page reads from the local `/api/methodology` endpoint. That page is for user-facing explanation; this README is the repository setup and verification document.

## Current Scope And Limitations

- V1 persists normalized data and published artifacts to SQLite, but source acquisition is still limited.
- The current efficiency gain is in raw-source persistence and normalized-cache reuse, not in high-volume crawler parallelism yet.
- Boss-style imported jobs can influence market metrics, but opinion signals never change homepage ranking.
- Xiaohongshu-style posts only appear as detail-page context through `opinionSignals` and `agentInsights`.
- The Xiaohongshu crawler is experimental and designed for low-frequency local runs with your own login state.
- Scheduled refresh currently runs inside the local API service process on a fixed 24h interval.
- Agent insights are deterministic offline summaries, not live model calls.
- If `CAREER_TRENDS_ANALYZER_MODE=llm` is enabled with valid OpenAI credentials, detail-page insights can be generated by the LLM workflow instead of the deterministic fallback.
- Career families are directional reference groups; counts are deduplicated within fixed 7d, 30d, and 90d windows.
- Salary movement can be unavailable for a window, in which case salary change is emitted as `null` and the trend formula falls back accordingly.
- The transition action area on detail pages is intentionally non-functional in this release.
