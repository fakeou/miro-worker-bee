# Career Trends Homepage V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an open-source career trends reference app with a treemap homepage, career detail pages, and a reusable core package that computes deduplicated job counts, salary movement, and a composite trend index for 20-30 career families.

**Architecture:** Use a `pnpm` TypeScript workspace with a thin React/Vite reference app in `apps/web` and a reusable computation package in `packages/core`. Seed V1 with a small structured dataset and a deterministic build step that emits homepage/detail payloads consumed by the app.

**Tech Stack:** `pnpm`, TypeScript, React, Vite, React Router, Vitest, Testing Library, Recharts, Node build scripts

---

## File Structure

### Workspace / Tooling

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `vitest.workspace.ts`
- Create: `.editorconfig`
- Create: `README.md`

### Core package

- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/src/types.ts`
- Create: `packages/core/src/careerFamilies.ts`
- Create: `packages/core/src/dedupe.ts`
- Create: `packages/core/src/salary.ts`
- Create: `packages/core/src/trend.ts`
- Create: `packages/core/src/aggregate.ts`
- Create: `packages/core/src/fixtures/rawJobs.ts`
- Create: `packages/core/src/fixtures/sampleFamilies.ts`
- Create: `packages/core/src/fixtures/sampleOpinions.ts`
- Create: `packages/core/tests/dedupe.test.ts`
- Create: `packages/core/tests/salary.test.ts`
- Create: `packages/core/tests/trend.test.ts`
- Create: `packages/core/tests/aggregate.test.ts`

### Data build

- Create: `scripts/build-reference-data.ts`
- Create: `apps/web/public/data/homepage.30d.json`
- Create: `apps/web/public/data/homepage.7d.json`
- Create: `apps/web/public/data/homepage.90d.json`
- Create: `apps/web/public/data/careers.json`
- Create: `apps/web/public/data/methodology.json`

### Web app

- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/router.tsx`
- Create: `apps/web/src/styles.css`
- Create: `apps/web/src/lib/loaders.ts`
- Create: `apps/web/src/pages/HomePage.tsx`
- Create: `apps/web/src/pages/CareerDetailPage.tsx`
- Create: `apps/web/src/pages/DataMethodologyPage.tsx`
- Create: `apps/web/src/components/TreemapBoard.tsx`
- Create: `apps/web/src/components/RankingsPanel.tsx`
- Create: `apps/web/src/components/TimeRangeTabs.tsx`
- Create: `apps/web/src/components/SearchBox.tsx`
- Create: `apps/web/src/components/TrendSummary.tsx`
- Create: `apps/web/src/components/TrendChart.tsx`
- Create: `apps/web/src/components/SubroleList.tsx`
- Create: `apps/web/src/components/SkillChangesCard.tsx`
- Create: `apps/web/src/components/TransitionPlaceholder.tsx`
- Create: `apps/web/src/components/EmptyState.tsx`
- Create: `apps/web/src/test/HomePage.test.tsx`
- Create: `apps/web/src/test/CareerDetailPage.test.tsx`
- Create: `apps/web/src/test/DataMethodologyPage.test.tsx`

## Assumptions

- This repository currently has no application code, so the plan boots a new workspace.
- V1 uses a deterministic seed dataset checked into the repo. No live scraping or login flow is included.
- Homepage search filters and highlights cards on the homepage; it does not navigate until the user clicks a card or ranking item.
- The detail-page transition entry is a non-functional CTA/mocked control only. No real upload, storage, or analysis backend is included.
- Low-confidence families render with a neutral visual treatment plus a low-confidence label in V1.
- Generated payloads are written into `apps/web/public/data/` so Vite can serve them without custom backend work.

## Payload Contracts

### Homepage payload

```ts
interface HomepagePayload {
  timeWindow: "7d" | "30d" | "90d";
  updatedAt: string;
  gainers: CareerCard[];
  losers: CareerCard[];
  cards: CareerCard[];
}

interface CareerCard {
  careerFamilyId: string;
  careerFamilyName: string;
  trendChangePct: number;
  trendIndex: number;
  dedupedJobCount: number;
  salaryChangePct: number | null;
  sampleSize: number;
  confidence: "high" | "medium" | "low";
}
```

### Detail payload

```ts
interface CareerDetailPayload {
  careerFamilyId: string;
  careerFamilyName: string;
  updatedAt: string;
  summary: {
    trendChangePct: number;
    trendIndex: number;
    dedupedJobCount: number;
    salaryChangePct: number | null;
    sampleSize: number;
    confidence: "high" | "medium" | "low";
  };
  trendSeries: Array<{
    label: string;
    trendIndex: number;
    dedupedJobCount: number;
    salaryChangePct: number | null;
  }>;
  subroleClusters: Array<{ name: string; jobCount: number }>;
  skillChanges: {
    rising: string[];
    falling: string[];
    fastestChanging: string[];
  };
  adjacentCareerFamilies: Array<{
    careerFamilyId: string;
    careerFamilyName: string;
  }>;
}
```

## Task 1: Bootstrap the Workspace

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `vitest.workspace.ts`
- Create: `.editorconfig`

- [ ] **Step 1: Write the failing workspace smoke test**

Create `package.json` scripts that reference missing workspaces first:

```json
{
  "name": "miro-worker-bee",
  "private": true,
  "scripts": {
    "build:data": "tsx scripts/build-reference-data.ts",
    "build": "pnpm build:data && pnpm -r build",
    "test": "vitest run",
    "dev:web": "pnpm --filter @career-trends/web dev"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.3.0",
    "@types/node": "^22.14.0",
    "@types/react": "^19.1.2",
    "@types/react-dom": "^19.1.2",
    "@vitejs/plugin-react": "^4.3.4",
    "jsdom": "^26.1.0",
    "tsx": "^4.19.3",
    "typescript": "^5.8.3",
    "vite": "^6.2.5",
    "vitest": "^3.1.1"
  }
}
```

- [ ] **Step 2: Run the workspace test command to confirm setup is incomplete**

Run: `pnpm test`
Expected: FAIL because the workspace is incomplete.
Accept either:
- `vitest: command not found` before dependencies are installed, or
- a workspace/config-related Vitest failure if dependencies are already present

- [ ] **Step 3: Add workspace config and shared TS config**

Create:

```yaml
# pnpm-workspace.yaml
packages:
  - apps/*
  - packages/*
```

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "jsx": "react-jsx",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

- [ ] **Step 4: Add a root Vitest workspace config**

```ts
// vitest.workspace.ts
import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "packages/core",
  "apps/web",
]);
```

- [ ] **Step 5: Run test command again**

Run: `pnpm test`
Expected: FAIL because package-level configs and workspace packages are still missing.
Accept either:
- the same dependency/bootstrap failure if dependencies are still not installed, or
- a workspace/package-level configuration failure once dependencies are available

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json vitest.workspace.ts .editorconfig
git commit -m "chore: bootstrap workspace"
```

## Task 2: Define Core Types, Career Families, and Seed Fixtures

**Files:**
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/src/types.ts`
- Create: `packages/core/src/careerFamilies.ts`
- Create: `packages/core/src/fixtures/rawJobs.ts`
- Create: `packages/core/src/fixtures/sampleFamilies.ts`
- Test: `packages/core/tests/aggregate.test.ts`

- [ ] **Step 1: Write the failing aggregate contract test**

```ts
import { describe, expect, it } from "vitest";
import { sampleFamilies } from "../src/fixtures/sampleFamilies";

describe("sample family coverage", () => {
  it("defines between 20 and 30 career families", () => {
    expect(sampleFamilies.length).toBeGreaterThanOrEqual(20);
    expect(sampleFamilies.length).toBeLessThanOrEqual(30);
  });
});
```

- [ ] **Step 2: Run the failing test**

Run: `pnpm --filter @career-trends/core test -- --run packages/core/tests/aggregate.test.ts`
Expected: FAIL because package and fixtures do not exist

- [ ] **Step 3: Create core package and type definitions**

Create package config with runnable scripts:

```json
{
  "name": "@career-trends/core",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "scripts": {
    "test": "vitest run packages/core/tests"
  }
}
```

Key types:

```ts
export type TimeWindow = "7d" | "30d" | "90d";

export interface RawJobPosting {
  id: string;
  title: string;
  company: string;
  city: string;
  salaryMin: number | null;
  salaryMax: number | null;
  postedAt: string;
  familyId: string;
  window: TimeWindow;
}

export interface CareerFamily {
  id: string;
  name: string;
  category: "engineering" | "product" | "operations" | "sales" | "design" | "support";
  subroles: string[];
}
```

- [ ] **Step 4: Add the initial 20-30 family fixture and a raw-jobs fixture**

Include recognizable families like `product-manager`, `frontend-engineer`, `customer-success`, `sales-manager`, `data-analyst`, `test-engineer`, `hr`, etc.

- [ ] **Step 5: Export the fixtures through the package index**

```ts
export * from "./types";
export * from "./careerFamilies";
```

- [ ] **Step 6: Run the core test**

Run: `pnpm --filter @career-trends/core test -- --run packages/core/tests/aggregate.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add packages/core
git commit -m "feat: add core schemas and seed career families"
```

## Task 3: Implement Deduplication and Salary Normalization

**Files:**
- Create: `packages/core/src/dedupe.ts`
- Create: `packages/core/src/salary.ts`
- Test: `packages/core/tests/dedupe.test.ts`
- Test: `packages/core/tests/salary.test.ts`

- [ ] **Step 1: Write the failing dedupe test**

```ts
import { describe, expect, it } from "vitest";
import { dedupeJobs } from "../src/dedupe";

describe("dedupeJobs", () => {
  it("collapses repeated postings using a stable signature", () => {
    const jobs = [
      { title: "Product Manager", company: "A", city: "Shanghai", salaryMin: 20, salaryMax: 30, postedAt: "2026-03-01", familyId: "product-manager", window: "30d", id: "1" },
      { title: "Product Manager", company: "A", city: "Shanghai", salaryMin: 20, salaryMax: 30, postedAt: "2026-03-03", familyId: "product-manager", window: "30d", id: "2" },
    ];
    expect(dedupeJobs(jobs)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Write the failing salary normalization test**

```ts
import { describe, expect, it } from "vitest";
import { medianSalary } from "../src/salary";

describe("medianSalary", () => {
  it("returns the median midpoint across postings with salary data", () => {
    expect(medianSalary([
      { salaryMin: 10, salaryMax: 20 },
      { salaryMin: 20, salaryMax: 30 },
      { salaryMin: 30, salaryMax: 40 },
    ])).toBe(25);
  });
});
```

- [ ] **Step 3: Run the tests to verify failure**

Run: `pnpm --filter @career-trends/core test -- --run packages/core/tests/dedupe.test.ts packages/core/tests/salary.test.ts`
Expected: FAIL because implementations do not exist

- [ ] **Step 4: Implement minimal deterministic helpers**

```ts
export function dedupeJobs(jobs: RawJobPosting[]) {
  const seen = new Map<string, RawJobPosting>();
  for (const job of jobs) {
    const key = [job.familyId, job.title, job.company, job.city, job.salaryMin, job.salaryMax].join("|");
    if (!seen.has(key)) seen.set(key, job);
  }
  return [...seen.values()];
}
```

```ts
export function medianSalary(jobs: Array<{ salaryMin: number | null; salaryMax: number | null }>) {
  const values = jobs
    .filter((job) => job.salaryMin != null && job.salaryMax != null)
    .map((job) => ((job.salaryMin as number) + (job.salaryMax as number)) / 2)
    .sort((a, b) => a - b);
  if (values.length === 0) return null;
  return values[Math.floor(values.length / 2)];
}
```

- [ ] **Step 5: Run the tests**

Run: `pnpm --filter @career-trends/core test -- --run packages/core/tests/dedupe.test.ts packages/core/tests/salary.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/dedupe.ts packages/core/src/salary.ts packages/core/tests
git commit -m "feat: add deduplication and salary normalization"
```

## Task 4: Implement Trend Aggregation and Generated Payloads

**Files:**
- Create: `packages/core/src/trend.ts`
- Create: `packages/core/src/aggregate.ts`
- Create: `scripts/build-reference-data.ts`
- Modify: `package.json`
- Test: `packages/core/tests/trend.test.ts`
- Test: `packages/core/tests/aggregate.test.ts`

- [ ] **Step 1: Write the failing trend-index test**

```ts
import { describe, expect, it } from "vitest";
import { computeTrendChange } from "../src/trend";

describe("computeTrendChange", () => {
  it("combines job-count and salary deltas into one score", () => {
    expect(computeTrendChange({ jobDeltaPct: 10, salaryDeltaPct: 5 })).toBeGreaterThan(10);
  });
});
```

- [ ] **Step 2: Write the failing homepage aggregation test**

```ts
import { describe, expect, it } from "vitest";
import { buildHomepagePayload } from "../src/aggregate";
import { rawJobs } from "../src/fixtures/rawJobs";
import { sampleFamilies } from "../src/fixtures/sampleFamilies";

describe("buildHomepagePayload", () => {
  it("returns ranked families for one time window", () => {
    const result = buildHomepagePayload(rawJobs, sampleFamilies, "30d");
    expect(result.cards.length).toBeGreaterThan(0);
    expect(result.gainers.length).toBe(5);
    expect(result.losers.length).toBe(5);
  });
});
```

- [ ] **Step 3: Run the tests to confirm failure**

Run: `pnpm --filter @career-trends/core test -- --run packages/core/tests/trend.test.ts packages/core/tests/aggregate.test.ts`
Expected: FAIL because trend and aggregation logic do not exist

- [ ] **Step 4: Implement a deterministic V1 trend index**

Use a documented formula in code comments, for example:

```ts
export function computeTrendChange(input: { jobDeltaPct: number; salaryDeltaPct: number }) {
  return input.jobDeltaPct * 0.7 + input.salaryDeltaPct * 0.3;
}
```

Implement homepage aggregation to return:

- `cards`
- `gainers` (top 5 positive)
- `losers` (top 5 negative)
- `updatedAt`

Implement detail aggregation to return:

- `summary`
- `trendSeries`
- `subroleClusters`
- `skillChanges`
- `adjacentCareerFamilies`
- `confidence`

- [ ] **Step 5: Implement the data-build script**

The script should import core helpers and write:

- `apps/web/public/data/homepage.7d.json`
- `apps/web/public/data/homepage.30d.json`
- `apps/web/public/data/homepage.90d.json`
- `apps/web/public/data/careers.json`
- `apps/web/public/data/methodology.json`

Document the trend formula version and weights in both generated methodology data and `README.md`.

- [ ] **Step 6: Run data build and tests**

Run: `pnpm build:data`
Expected: PASS and generated JSON files appear under `apps/web/public/data/`

Run: `pnpm --filter @career-trends/core test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add packages/core scripts/build-reference-data.ts apps/web/public/data package.json README.md
git commit -m "feat: add trend aggregation and generated payloads"
```

## Task 5: Build the Web App Shell and Routing

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/router.tsx`
- Create: `apps/web/src/styles.css`
- Create: `apps/web/src/lib/loaders.ts`
- Test: `apps/web/src/test/DataMethodologyPage.test.tsx`

- [ ] **Step 1: Write the failing router smoke test**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "../App";
import { it, expect } from "vitest";

it("renders the app shell", () => {
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByText(/career trends/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the web test to verify failure**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/DataMethodologyPage.test.tsx`
Expected: FAIL because the app package does not exist

- [ ] **Step 3: Create the Vite app shell and router**

Create package config with explicit scripts/dependencies:

```json
{
  "name": "@career-trends/web",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run apps/web/src/test"
  },
  "dependencies": {
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "react-router-dom": "^7.5.1",
    "recharts": "^2.15.1"
  }
}
```

Routes:

- `/` -> `HomePage`
- `/career/:careerId` -> `CareerDetailPage`
- `/methodology` -> `DataMethodologyPage`

Load generated JSON via fetch from `/data/*.json` under `apps/web/public/data/`.

- [ ] **Step 4: Add baseline styling**

Create one global stylesheet with:

- neutral light theme
- data-dashboard layout primitives
- responsive containers
- card and treemap tile styles

- [ ] **Step 5: Run the web smoke test**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/DataMethodologyPage.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "feat: add reference app shell and routing"
```

## Task 6: Implement Homepage Treemap, Rankings, Search, and Time Switching

**Files:**
- Create: `apps/web/src/pages/HomePage.tsx`
- Create: `apps/web/src/components/TreemapBoard.tsx`
- Create: `apps/web/src/components/RankingsPanel.tsx`
- Create: `apps/web/src/components/TimeRangeTabs.tsx`
- Create: `apps/web/src/components/SearchBox.tsx`
- Create: `apps/web/src/components/EmptyState.tsx`
- Test: `apps/web/src/test/HomePage.test.tsx`

- [ ] **Step 1: Write the failing homepage test**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HomePage } from "../pages/HomePage";
import { it, expect } from "vitest";

it("renders top 5 gainers, top 5 losers, and treemap cards", async () => {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(await screen.findByText(/top 5 gainers/i)).toBeInTheDocument();
  expect(screen.getByText(/top 5 losers/i)).toBeInTheDocument();
});
```

- [ ] **Step 1b: Write explicit interaction tests for time switching and search**

```tsx
it("switches from 30D to 7D", async () => {
  // render page, click 7D tab, assert changed metric text
});

it("filters and highlights a matching family without navigating", async () => {
  // type into search, assert one family remains highlighted on the homepage
});
```

- [ ] **Step 2: Run the failing homepage test**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/HomePage.test.tsx`
Expected: FAIL because homepage components do not exist

- [ ] **Step 3: Implement the homepage using generated data**

Requirements:

- default `30d`
- switch to `7d` and `90d`
- `Top 5 Gainers`
- `Top 5 Losers`
- treemap tiles showing family name, trend percent, job count, salary change
- search filters and highlights matching families without redirecting

- [ ] **Step 4: Handle low-confidence/missing-data families**

Render them with a neutral tile treatment plus a visible low-confidence badge.

Use the same rule in loader and UI so behavior stays consistent.

- [ ] **Step 5: Run homepage tests**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/HomePage.test.tsx`
Expected: PASS

- [ ] **Step 6: Run the app manually**

Run: `pnpm --filter @career-trends/web dev`
Expected: homepage loads with rankings, treemap, search, and time switcher

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/pages/HomePage.tsx apps/web/src/components apps/web/src/test/HomePage.test.tsx
git commit -m "feat: build career trends homepage"
```

## Task 7: Implement Career Detail Page and Transition Placeholder

**Files:**
- Create: `apps/web/src/pages/CareerDetailPage.tsx`
- Create: `apps/web/src/components/TrendSummary.tsx`
- Create: `apps/web/src/components/TrendChart.tsx`
- Create: `apps/web/src/components/SubroleList.tsx`
- Create: `apps/web/src/components/SkillChangesCard.tsx`
- Create: `apps/web/src/components/TransitionPlaceholder.tsx`
- Test: `apps/web/src/test/CareerDetailPage.test.tsx`

- [ ] **Step 1: Write the failing detail-page test**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CareerDetailPage } from "../pages/CareerDetailPage";
import { it, expect } from "vitest";

it("renders market metrics above the transition placeholder", async () => {
  render(
    <MemoryRouter initialEntries={["/career/product-manager"]}>
      <Routes>
        <Route path="/career/:careerId" element={<CareerDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText(/deduplicated job count/i)).toBeInTheDocument();
  expect(screen.getByText(/upload resume/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the failing detail-page test**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/CareerDetailPage.test.tsx`
Expected: FAIL because detail components do not exist

- [ ] **Step 3: Implement the market layer**

Render:

- career family title
- 30d trend change
- deduplicated job count
- salary change
- sample size
- updated time
- trend chart
- subrole list
- skill-change summary

- [ ] **Step 4: Implement the action layer as a strict placeholder**

Use a visible CTA-like card, but no backend:

```tsx
<button type="button" disabled>
  Upload resume (coming later)
</button>
```

Add adjacent career families and short explanatory copy.

- [ ] **Step 5: Run the detail-page test**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/CareerDetailPage.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/pages/CareerDetailPage.tsx apps/web/src/components apps/web/src/test/CareerDetailPage.test.tsx
git commit -m "feat: add career detail page"
```

## Task 8: Add Data Explanation Page, Verification, and Release Readiness

**Files:**
- Create: `apps/web/src/pages/DataMethodologyPage.tsx`
- Modify: `apps/web/src/pages/HomePage.tsx`
- Modify: `apps/web/src/pages/CareerDetailPage.tsx`
- Modify: `README.md`
- Test: `apps/web/src/test/DataMethodologyPage.test.tsx`

- [ ] **Step 1: Write the failing methodology-page test**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DataMethodologyPage } from "../pages/DataMethodologyPage";
import { it, expect } from "vitest";

it("explains metrics, sources, and limitations", () => {
  render(
    <MemoryRouter>
      <DataMethodologyPage />
    </MemoryRouter>,
  );
  expect(screen.getByText(/metric definitions/i)).toBeInTheDocument();
  expect(screen.getByText(/known limitations/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the failing methodology-page test**

Run: `pnpm --filter @career-trends/web test -- --run apps/web/src/test/DataMethodologyPage.test.tsx`
Expected: FAIL because page does not exist

- [ ] **Step 3: Implement the methodology page and wire links**

Include:

- metric definitions
- source categories
- update cadence
- known limitations
- repository/method link

- [ ] **Step 4: Add README setup and verification instructions**

Document:

- install
- build generated data
- run app
- run tests
- project structure

- [ ] **Step 5: Run full verification**

Run: `pnpm test`
Expected: PASS

Run: `pnpm build`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/pages/DataMethodologyPage.tsx apps/web/src apps/web/src/test README.md
git commit -m "docs: add methodology page and usage guide"
```

## Final Verification Checklist

- [ ] `pnpm build:data`
- [ ] `pnpm --filter @career-trends/core test`
- [ ] `pnpm --filter @career-trends/web test`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] Manually verify:
  - Homepage defaults to `30D`
  - Search filters/highlights on the homepage only
  - Rankings show exactly 5 gainers and 5 losers
  - Treemap tiles use area for job count and color for trend
  - Detail page shows market layer above action layer
  - Transition entry remains non-functional

## Notes for Implementers

- Keep V1 deterministic. Do not introduce scraping, background jobs, auth, or storage.
- Prefer boring and explicit data contracts over clever derived state.
- Treat the treemap, rankings, and detail payloads as the first stable API of this project.
- If a family lacks enough data, mark it neutral or exclude it rather than inventing precision.
