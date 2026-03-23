# Miro Worker Bee

This repository is an open-source career trends infrastructure/reference app.

## Data Build

Run `pnpm build:data` to generate the reference JSON payloads under `apps/web/public/data/`.

## Trend Formula

Trend scoring currently uses documented formula version `v1-weighted-deltas`:

- `trendIndex = jobDeltaPct * 0.7 + salaryDeltaPct * 0.3`
- `jobDeltaPct` compares current-window postings-per-day against the average postings-per-day across that career family's windows with postings
- `salaryDeltaPct` compares current-window median salary against the average median salary across that career family's windows with salary data
- `confidence` is `high` when `sampleSize >= 3`, `medium` when `sampleSize === 2`, otherwise `low`
