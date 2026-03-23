import type { CSSProperties } from "react";

import type { CareerCard } from "@career-trends/core";
import { Link } from "react-router-dom";

import { EmptyState } from "./EmptyState";

interface TreemapBoardProps {
  cards: CareerCard[];
  query: string;
}

function formatPercent(value: number | null) {
  if (value === null) {
    return "N/A";
  }

  return `${value.toFixed(1)}%`;
}

function getTileSpan(card: CareerCard, index: number) {
  const jobWeight = Math.ceil(card.dedupedJobCount / 30);
  const trendWeight = Math.ceil(Math.abs(card.trendChangePct) / 18);

  return Math.min(4, Math.max(1, jobWeight + trendWeight + (index === 0 ? 1 : 0)));
}

function renderHighlightedName(name: string, query: string) {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return name;
  }

  const matchIndex = name.toLowerCase().indexOf(normalizedQuery);

  if (matchIndex === -1) {
    return name;
  }

  const beforeMatch = name.slice(0, matchIndex);
  const match = name.slice(matchIndex, matchIndex + normalizedQuery.length);
  const afterMatch = name.slice(matchIndex + normalizedQuery.length);

  return (
    <>
      {beforeMatch}
      <mark>{match}</mark>
      {afterMatch}
    </>
  );
}

export function TreemapBoard({ cards, query }: TreemapBoardProps) {
  return (
    <section
      className="treemap-board-panel"
      role="region"
      aria-label="Career market board"
    >
      <header className="treemap-board-header">
        <div>
          <p className="placeholder-label">Treemap board</p>
          <h3 className="treemap-board-title">Career market board</h3>
        </div>
        <p className="treemap-board-copy">
          Tile size leans on hiring volume and movement to keep the page feeling
          like a market board instead of a list.
        </p>
      </header>

      {cards.length > 0 ? (
        <div className="treemap-grid">
          {cards.map((card, index) => {
            const tone =
              card.confidence === "low"
                ? "neutral"
                : card.trendChangePct > 0
                  ? "gainer"
                  : card.trendChangePct < 0
                    ? "loser"
                    : "flat";

            return (
              <article
                key={card.careerFamilyId}
                className="treemap-tile"
                data-tone={tone}
                style={
                  {
                    "--tile-span": `${getTileSpan(card, index)}`,
                  } as CSSProperties
                }
              >
                <Link
                  className="treemap-tile-link"
                  to={`/career/${card.careerFamilyId}`}
                >
                  <div className="treemap-tile-head">
                    <p className="treemap-family-name">
                      {renderHighlightedName(card.careerFamilyName, query)}
                    </p>
                    <div className="treemap-badges">
                      {query.trim() ? (
                        <span className="search-match-badge">Search match</span>
                      ) : null}
                      {card.confidence === "low" ? (
                        <span className="confidence-badge">Low confidence</span>
                      ) : null}
                    </div>
                  </div>

                  <p className="treemap-trend-change">
                    {formatPercent(card.trendChangePct)}
                  </p>

                  <dl className="treemap-metrics">
                    <div>
                      <dt>Jobs</dt>
                      <dd>{card.dedupedJobCount}</dd>
                    </div>
                    <div>
                      <dt>Salary</dt>
                      <dd>{formatPercent(card.salaryChangePct)}</dd>
                    </div>
                    <div>
                      <dt>Samples</dt>
                      <dd>{card.sampleSize}</dd>
                    </div>
                  </dl>
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No career families match this search"
          copy="Try a broader family name to bring the market board back into view."
        />
      )}
    </section>
  );
}
