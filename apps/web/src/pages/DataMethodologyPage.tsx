import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import {
  DataNotReadyError,
  type MethodologyPayload,
  loadMethodology,
} from "../lib/loaders";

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
    importedSources: findNoteByKeywords(
      notes,
      ["imported source categories", "boss-style", "xiaohongshu-style"],
      "Imported source categories currently include Boss-style job records plus Xiaohongshu-style opinion posts and comments.",
    ),
    snapshotDate: findNoteByKeywords(
      notes,
      ["fixed snapshot date"],
      "A fixed snapshot date is used to assign deterministic 7d, 30d, and 90d windows.",
    ),
    opinionBoundary: findNoteByKeywords(
      notes,
      ["detail-only context", "homepage trend ranking"],
      "Opinion signals remain detail-only context and do not change homepage trend ranking in V1.",
    ),
    offlineInsights: findNoteByKeywords(
      notes,
      ["deterministic structured summaries", "live model calls"],
      "Agent insights are generated offline as deterministic structured summaries rather than live model calls.",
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
    notes.opinionBoundary,
    "Deduplicated counts compare seeded career families inside fixed windows, so they are directional references rather than full market totals.",
  ];
}

const sourceCategories = [
  "Seed job posting fixtures plus imported Boss-style job records for market-layer reference coverage.",
  "Imported Xiaohongshu-style discussion posts and comments for detail-only opinion signals and supporting evidence.",
  "Career family taxonomy that groups related roles into one comparable homepage card and detail page.",
  "Generated machine-readable payloads for homepage snapshots, career detail payloads, and methodology metadata.",
];

export function DataMethodologyPage() {
  const [payload, setPayload] = useState<MethodologyPayload | null>(null);
  const [status, setStatus] = useState<
    "loading" | "ready" | "initializing" | "error"
  >("loading");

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
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setPayload(null);

        if (error instanceof DataNotReadyError) {
          setStatus("initializing");
          return;
        }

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

  if (status === "initializing" && !payload) {
    return (
      <section className="page-card">
        <header className="page-header">
          <p className="page-kicker">Reference methods</p>
          <h2 className="page-title">Initializing methodology</h2>
          <p className="page-copy">
            The data service is generating the first dataset. Methodology notes
            will appear after initialization completes.
          </p>
        </header>

        <div className="page-alert" role="status">
          Initial data sync is still running.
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
  const notes = extractMethodologyNotes(payload.notes);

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
              Stored payloads refresh whenever the data service completes a sync.
            </li>
            <li>
              Windowed outputs are published for 7d, 30d, and 90d comparisons.
            </li>
            <li>{notes.snapshotDate}</li>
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

        <section className="methodology-panel">
          <p className="placeholder-label">Analysis</p>
          <h3 className="methodology-title">Detail-only insight rules</h3>
          <ul className="methodology-list">
            <li>{notes.importedSources}</li>
            <li>{notes.offlineInsights}</li>
            <li>{notes.opinionBoundary}</li>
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
            <a className="route-link" href="/api/methodology">
              Methodology JSON
            </a>
            <a className="route-link" href="/api/careers">
              Career detail data
            </a>
            <a className="route-link" href="/api/homepage/30d">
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
