# Career Trends Homepage V1 Design

## Summary

This project will start as an open-source career trends infrastructure with a reference web app. V1 is not a full product and not a career counseling system. V1 focuses on a market-style homepage that helps users see how major career families are changing over time, then drill into a detail page that combines market context with a lightweight transition entry point.

The homepage should feel closer to a market terminal than a content feed. It will show 20-30 recognizable white-collar career families as a heatmap plus gainers/losers lists. Users click a career card to open a detail page with two clear layers: market data on top, transition entry on bottom.

## Goals

- Provide a credible, comparable overview of major career-family movement.
- Establish a reusable open-source data model for career families, job counts, pay movement, and trend scoring.
- Ship a reference app that demonstrates the infrastructure without pretending to be a complete product.
- Preserve a clean path to future resume analysis and transition recommendation features.

## Key Terms

- `Treemap`: the main homepage visualization. Card area encodes deduplicated job count and card color encodes trend direction/magnitude.
- `Transition entry placeholder`: a non-functional CTA or mock UI that signals future resume-analysis and transition workflows without implementing upload, storage, or parsing in V1.

## Non-Goals

- Predict job replacement rates or career extinction.
- Deliver full personalized career advice in V1.
- Build login, community, long-form editorial content, or a complete resume-analysis flow.
- Use public opinion signals as a homepage ranking driver.
- Optimize for virality over clarity and trust.

## Product Definition

### Positioning

V1 is an open-source career trends infrastructure plus a reference homepage.

- The homepage answers: "What is happening in the market?"
- The detail page answers: "What is happening in this career family, and where could this connect to transition analysis later?"

### Core User Journey

1. User lands on the homepage.
2. User scans a market-like treemap and gainers/losers lists.
3. User clicks a career family card.
4. User sees market details for that family.
5. User sees a transition entry section but does not yet receive a full personalized report.

## Information Architecture

### Homepage

The homepage contains four sections:

1. Top bar
   - Project name
   - Time scale switcher: 7D / 30D / 90D
   - Career-family search
   - Data explanation entry
2. Rankings
   - Top 5 Gainers
   - Top 5 Losers
3. Main treemap
   - 20-30 career-family cards
4. Footer explanation
   - Data updated time
   - Sample scope
   - Method/disclaimer link

Search behavior in V1 should filter and highlight matching career families on the homepage. The user reaches a detail page only by selecting a career-family card or ranking item.

### Detail Page

The detail page is split into two layers:

1. Market layer
   - Career-family summary
   - Trend chart
   - Detail metrics
     - Deduplicated job count
     - Salary change
     - Sample size
     - Updated time
   - Sub-role clusters
   - Skill-change summary
2. Action layer
   - Adjacent career families
   - Non-functional transition entry placeholder CTA
   - Lightweight explanation of future next steps

### Data Explanation Page

This page documents:

- Metric definitions
- Data source categories
- Update cadence
- Known limitations
- Link to repository and method details

## Data Model

### Modeling Unit

The homepage unit is a standard career family, not a fine-grained role.

Examples:

- Product Manager
- Frontend Engineer
- Customer Success

Fine-grained roles are grouped under the family and shown only on the detail page.

Examples:

- Product Manager
  - AI Product Manager
  - Growth Product Manager
  - Commercial Product Manager

### Core V1 Fields

Each career family needs these minimum fields:

- `career_family_id`
- `career_family_name`
- `time_window`
- `deduped_job_count`
- `salary_change`
- `trend_index`
- `trend_change_pct`
- `sample_size`
- `updated_at`

### Supporting Detail Fields

- `subrole_clusters`
- `top_skill_changes`
- `city_distribution`
- `salary_range_summary`

## Homepage Card Rules

Each treemap card shows:

- Career family name
- Trend change percentage
- Deduplicated job count
- Salary change

Visual rules:

- Area = deduplicated job count
- Color = trend direction and magnitude
- International convention: green for up, red for down

Low-sample or low-confidence families should either:

- render with a neutral visual treatment plus an explicit low-confidence label, or
- be excluded from the homepage until data quality improves

The homepage defaults to 30D, with 7D and 90D available as switches.

## Trend Metric

V1 uses a composite trend index driven by:

- Job-count movement
- Salary movement

For V1, the homepage can behave like a black box, but the repository must document the formula, weights, and versioning. This preserves a clean UX while keeping the project aligned with its open-source infrastructure goal.

## Data Source Layers

### Core Market Layer

Primary use:

- Job demand
- Salary movement
- Career-family counts
- Trend index inputs

Suggested sources:

- Job posting sources
- Company careers pages as a validation layer

### Detail Layer

Primary use:

- Skill changes
- Sub-role clustering
- City and pay distribution

Derived mainly from structured and parsed job data.

### Opinion Layer

Primary use:

- Discussion themes
- Career misunderstandings
- Transition anxiety themes

This layer should not feed the homepage trend index in V1. It is optional detail-layer context for later versions.

### User Input Layer

Primary use:

- Future resume upload
- Future target-role selection
- Future transition analysis

In V1 this exists only as placeholder entry metadata in the UI. There is no real upload, storage, parsing, or personalized analysis workflow.

## Initial Coverage Strategy

V1 should cover 20-30 high-interest career families, selected by:

- Strong recognition
- Sufficient sample size
- Category diversity
- A mix of rising, flat, and declining families
- Clean future decomposition into sub-role clusters

Exact seed selection is intentionally deferred to implementation so it can follow actual source coverage and data quality.

Suggested category coverage:

- Engineering
- Product
- Operations
- Sales / Business
- Design
- Support / Functional roles

## Architecture

### Reference App

The reference app should be thin and responsible for:

- Homepage rendering
- Heatmap rendering
- Rankings
- Detail page rendering
- Data explanation page

### Core Engine

The core package should own:

- Career-family schema
- Role clustering rules
- Job deduplication logic
- Salary normalization
- Trend index computation
- Source adapter interfaces
- Detail-page aggregation logic

### Suggested Package Boundaries

- `apps/web`
- `packages/core`
- `packages/adapters`
- `packages/parser`
- `docs`

The repository does not need to start as a monorepo, but the design should preserve these boundaries.

## Data Flow

1. Source adapters ingest market data.
2. Parser/normalizer maps raw roles into standardized career families.
3. Deduplication reduces repeated postings into comparable job counts.
4. Salary normalization produces comparable salary movement data.
5. Trend computation combines demand and salary movement into a trend index.
6. Aggregation builds homepage and detail-page payloads.
7. Reference app renders these payloads without embedding source-specific assumptions.

## Error Handling and Trust Boundaries

V1 must prefer explicit uncertainty over false precision.

- If a career family lacks enough data, mark it as low-confidence or exclude it.
- If salary coverage is sparse, show reduced-detail summaries instead of implying precision.
- If role mapping is ambiguous, keep the family stable and push ambiguity into detail metadata.
- Always show update time and sample-size context.

The UI should avoid replacement-rate claims, countdown language, or hard forecasts.

## Testing Strategy

V1 testing should focus on correctness of structure and metric consistency, not prediction quality.

### Core tests

- Career-family mapping tests
- Job deduplication tests
- Salary normalization tests
- Trend-index calculation tests
- Aggregation contract tests for homepage and detail pages

### App tests

- Homepage renders the expected card set
- Rankings reflect trend-index ordering
- Detail page shows market layer above action layer
- Time-window switching updates the view without breaking card structure
- Homepage search filters/highlights matching career families without bypassing the homepage layout

## MVP Scope

### Included

- Homepage
- Detail page
- Data explanation page
- 20-30 career families
- Deduplicated job counts
- Salary movement
- Composite trend index
- Rankings and treemap
- Transition entry placeholders on detail pages, implemented as non-functional CTAs or mock UI only

### Excluded

- Replacement-rate models
- Personalized reports
- Resume-analysis end-to-end flow
- Social features
- Content feeds
- Full opinion-signal integration
- Heavy forecasting systems

## MVP Success Criteria

V1 is successful if:

- Users can understand the homepage as a market-style overview.
- Users can compare 20-30 career families with stable, credible metrics.
- Detail pages consistently explain what is happening in a career family.
- The project reads as reusable infrastructure, not as a throwaway visualization.
- The architecture leaves a clean extension path toward future transition analysis.

## Recommended Implementation Approach

Use the balanced implementation path:

- Build a small but real structured dataset for 20-30 career families.
- Implement the core metric pipeline and data contracts early.
- Build the homepage and detail pages against those contracts.

This is the best fit for the project's dual purpose: infrastructure plus reference app.
