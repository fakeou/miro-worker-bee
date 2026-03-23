# Miro Worker Bee

Open-source career trends infrastructure plus a reference web app. The current V1 scope ships deterministic generated JSON for a homepage treemap, career detail pages, and a methodology page. It is not a live market feed and it does not include resume analysis or personalized recommendations.

## Install

```bash
pnpm install
```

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

## Run The App

Start the Vite app:

```bash
pnpm dev:web
```

The app shell exposes:

- `/` for the market board homepage
- `/career/:careerId` for generated career detail views
- `/methodology` for metric definitions, source categories, update cadence, and limitations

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
scripts/
  build-reference-data.ts  Emits the generated web payloads
docs/
  superpowers/          Design and implementation planning artifacts
```

## Methodology Snapshot

Trend scoring currently uses formula version `v1-weighted-deltas`:

- `trendIndex = jobDeltaPct * 0.7 + salaryDeltaPct * 0.3`
- `jobDeltaPct` compares current-window postings-per-day against the average postings-per-day across windows with postings
- `salaryDeltaPct` compares current-window median salary against the average median salary across windows with salary data
- `confidence` is `high` when `sampleSize >= 3`, `medium` when `sampleSize === 2`, otherwise `low`

The browser methodology page reads from `apps/web/public/data/methodology.json`. That page is for user-facing explanation; this README is the repository setup and verification document.

## Current Scope And Limitations

- V1 uses checked-in fixtures and generated JSON, not live scraping or scheduled ingestion.
- Career families are directional reference groups; counts are deduplicated within fixed 7d, 30d, and 90d windows.
- Salary movement can be unavailable for a window, in which case salary change is emitted as `null` and the trend formula falls back accordingly.
- The transition action area on detail pages is intentionally non-functional in this release.
