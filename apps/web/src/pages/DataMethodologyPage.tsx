import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { type MethodologyPayload, loadMethodology } from "../lib/loaders";

function findNoteByKeywords(
  notes: string[],
  keywords: string[],
  fallback: string,
) {
  const match = notes.find((note) => {
    const normalizedNote = note.toLowerCase();
    return keywords.every((keyword) => normalizedNote.includes(keyword));
  });

  return match ?? fallback;
}

function extractMethodologyNotes(notes: string[]) {
  return {
    dedupedJobCount: findNoteByKeywords(
      notes,
      ["deduplicated", "aggregation"],
      "Each family is deduplicated within each time window before aggregation.",
    ),
    jobDemandNormalization: findNoteByKeywords(
      notes,
      ["postings-per-day"],
      "Job demand is normalized as postings-per-day for 7d, 30d, and 90d windows.",
    ),
    salaryFallback: findNoteByKeywords(
      notes,
      ["salarychangepct", "emitted as null"],
      "If the current window does not have enough salary data, salaryDeltaPct is treated as 0 for trend scoring and salaryChangePct is emitted as null.",
    ),
    singleScore: findNoteByKeywords(
      notes,
      ["trendchangepct", "trendindex"],
      "trendChangePct matches trendIndex in V1 for a single deterministic score.",
    ),
  };
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function buildMetricDefinitions(payload: MethodologyPayload) {
  const notes = extractMethodologyNotes(payload.notes);

  return [
    {
      term: "Trend index",
      description: `Formula ${payload.trendFormulaVersion} weights jobDeltaPct at ${payload.weights.jobDeltaPct} and salaryDeltaPct at ${payload.weights.salaryDeltaPct}.`,
    },
    {
      term: "Deduplicated job count",
      description: notes.dedupedJobCount,
    },
    {
      term: "Job demand normalization",
      description: notes.jobDemandNormalization,
    },
    {
      term: "Confidence labels",
      description: `High: ${payload.confidenceRules.high}. Medium: ${payload.confidenceRules.medium}. Low: ${payload.confidenceRules.low}.`,
    },
  ];
}

function buildKnownLimitations(payload: MethodologyPayload) {
  const notes = extractMethodologyNotes(payload.notes);

  return [
    "V1 uses deterministic, checked-in reference fixtures rather than live market ingestion.",
    notes.salaryFallback,
    notes.singleScore,
    "Deduplicated counts compare seeded career families inside fixed windows, so they are directional references rather than full market totals.",
  ];
}

const sourceCategories = [
  "Seed job posting fixtures with role, company, location, salary range, and time-window labels.",
  "Career family taxonomy that groups related roles into one comparable homepage card and detail page.",
  "Generated machine-readable payloads for homepage snapshots, career detail payloads, and methodology metadata.",
];

export function DataMethodologyPage() {
  const [payload, setPayload] = useState<MethodologyPayload | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let isActive = true;

    setStatus("loading");
    setPayload(null);

    void loadMethodology()
      .then((nextPayload) => {
        if (!isActive) {
          return;
        }

        setPayload(nextPayload);
        setStatus("ready");
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        setPayload(null);
        setStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, []);

  if (status === "loading" && !payload) {
    return (
      <section className="page-card">
        <header className="page-header">
          <p className="page-kicker">Reference methods</p>
          <h2 className="page-title">Loading methodology</h2>
          <p className="page-copy">
            Loading metric definitions, source scope, and known limitations from
            the generated methodology payload.
          </p>
        </header>

        <div className="page-alert" role="status">
          Loading methodology...
        </div>
      </section>
    );
  }

  if (status === "error" || !payload) {
    return (
      <section className="page-card">
        <header className="page-header">
          <p className="page-kicker">Reference methods</p>
          <h2 className="page-title">Data Methodology</h2>
          <p className="page-copy">
            The methodology payload could not be loaded for this route.
          </p>
        </header>

        <div className="page-alert" role="alert">
          Methodology data could not be loaded.
        </div>

        <div className="route-links">
          <Link className="route-link" to="/">
            Return to overview
          </Link>
          <Link className="route-link" to="/career/frontend-engineer">
            Open sample detail route
          </Link>
        </div>
      </section>
    );
  }

  const metricDefinitions = buildMetricDefinitions(payload);
  const knownLimitations = buildKnownLimitations(payload);

  return (
    <section className="page-card">
      <header className="page-header">
        <p className="page-kicker">Reference methods</p>
        <h2 className="page-title">Data Methodology</h2>
        <p className="page-copy">
          The board and detail pages read from generated JSON payloads. This
          page explains how V1 computes trend signals, what source categories
          feed the app, and where the current scope stops.
        </p>
      </header>

      <div className="homepage-summary">
        <span className="metric-chip">Formula {payload.trendFormulaVersion}</span>
        <span className="metric-chip">
          Updated {formatUpdatedAt(payload.updatedAt)}
        </span>
      </div>

      <div className="methodology-grid">
        <article className="methodology-panel methodology-panel-wide">
          <p className="placeholder-label">Scoring model</p>
          <h3 className="methodology-title">Metric definitions</h3>
          <dl className="methodology-definition-list">
            {metricDefinitions.map((item) => (
              <div key={item.term} className="methodology-definition-card">
                <dt>{item.term}</dt>
                <dd>{item.description}</dd>
              </div>
            ))}
          </dl>
        </article>

        <section className="methodology-panel">
          <p className="placeholder-label">Inputs</p>
          <h3 className="methodology-title">Source categories</h3>
          <ul className="methodology-list">
            {sourceCategories.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="methodology-panel">
          <p className="placeholder-label">Refresh</p>
          <h3 className="methodology-title">Update cadence</h3>
          <ul className="methodology-list">
            <li>
              Reference payloads regenerate whenever <code>pnpm build:data</code>{" "}
              runs.
            </li>
            <li>
              Windowed outputs are published for 7d, 30d, and 90d comparisons.
            </li>
            <li>Latest generated methodology payload: {formatUpdatedAt(payload.updatedAt)}.</li>
          </ul>
        </section>

        <section className="methodology-panel">
          <p className="placeholder-label">Caveats</p>
          <h3 className="methodology-title">Known limitations</h3>
          <ul className="methodology-list">
            {knownLimitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <aside className="methodology-panel methodology-panel-wide">
          <p className="placeholder-label">Artifacts</p>
          <h3 className="methodology-title">Method details and machine-readable links</h3>
          <p className="page-copy">
            If you need the raw app artifacts, use the generated payloads below.
            The repository README is the setup document for install, build, run,
            and test commands.
          </p>

          <div className="route-links">
            <a className="route-link" href="/repository-readme.md">
              Repository README
            </a>
            <a className="route-link" href="/data/methodology.json">
              Methodology JSON
            </a>
            <a className="route-link" href="/data/careers.json">
              Career detail data
            </a>
            <a className="route-link" href="/data/homepage.30d.json">
              Homepage 30d data
            </a>
            <Link className="route-link" to="/">
              Return to overview
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
