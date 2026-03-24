import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import { RankingsPanel } from "../components/RankingsPanel";
import { SearchBox } from "../components/SearchBox";
import { TimeRangeTabs } from "../components/TimeRangeTabs";
import { TreemapBoard } from "../components/TreemapBoard";
import {
  DataNotReadyError,
  type HomepagePayload,
  type TimeWindow,
  loadHomepage,
} from "../lib/loaders";

function matchesSearch(name: string, query: string) {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function HomePage() {
  const [timeWindow, setTimeWindow] = useState<TimeWindow>("30d");
  const [payload, setPayload] = useState<HomepagePayload | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<
    "loading" | "ready" | "initializing" | "error"
  >("loading");

  useEffect(() => {
    let isActive = true;

    setStatus("loading");
    setPayload(null);

    void loadHomepage(timeWindow)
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
  }, [timeWindow]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleCards =
    payload?.cards.filter((card) => matchesSearch(card.careerFamilyName, normalizedQuery)) ??
    [];

  return (
    <section className="page-card">
      <header className="page-header">
        <p className="page-kicker">Career movement reference</p>
        <h2 className="page-title">Market board by career family</h2>
        <p className="page-copy">
          Compare the latest family-level momentum across hiring volume, trend
          direction, and salary movement without leaving the homepage.
        </p>
      </header>

      <div className="homepage-toolbar">
        <TimeRangeTabs value={timeWindow} onChange={setTimeWindow} />
        <SearchBox value={query} onChange={setQuery} />
      </div>

      {status === "error" ? (
        <div className="page-alert" role="alert">
          Homepage data could not be loaded.
        </div>
      ) : null}

      {status === "initializing" ? (
        <div className="page-alert" role="status">
          Initial data sync is still running. Open the homepage again in a bit.
        </div>
      ) : null}

      {payload ? (
        <>
          <div className="homepage-summary">
            <span className="metric-chip">Window {payload.timeWindow.toUpperCase()}</span>
            <span className="metric-chip">
              Updated {formatUpdatedAt(payload.updatedAt)}
            </span>
            {normalizedQuery ? (
              <span className="metric-chip">Filter {visibleCards.length} matches</span>
            ) : null}
          </div>

          <div className="homepage-layout">
            <TreemapBoard cards={visibleCards} query={normalizedQuery} />

            <div className="homepage-rankings">
              <RankingsPanel
                title="Top 5 Gainers"
                tone="gainer"
                items={payload.gainers}
              />
              <RankingsPanel
                title="Top 5 Losers"
                tone="loser"
                items={payload.losers}
              />
            </div>
          </div>

          <aside className="page-alert methodology-callout">
            <div className="methodology-callout-copy">
              <p className="placeholder-label">Methodology</p>
              <p className="detail-panel-copy">
                Review metric definitions, source categories, update cadence,
                and known limitations behind this market board.
              </p>
            </div>

            <div className="route-links">
              <Link className="route-link" to="/methodology">
                View methodology
              </Link>
            </div>
          </aside>
        </>
      ) : null}

      {status === "loading" && !payload ? (
        <div className="page-alert" role="status">
          Loading homepage data...
        </div>
      ) : null}
    </section>
  );
}
