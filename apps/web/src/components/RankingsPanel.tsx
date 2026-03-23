import type { CareerCard } from "@career-trends/core";
import { Link } from "react-router-dom";

import { EmptyState } from "./EmptyState";

interface RankingsPanelProps {
  title: string;
  tone: "gainer" | "loser";
  items: CareerCard[];
}

function formatPercent(value: number | null) {
  if (value === null) {
    return "N/A";
  }

  return `${value.toFixed(1)}%`;
}

export function RankingsPanel({ title, tone, items }: RankingsPanelProps) {
  return (
    <section className="rankings-panel">
      <header className="rankings-panel-header">
        <p className="placeholder-label">Leaderboard</p>
        <h3 className="rankings-panel-title">{title}</h3>
      </header>

      {items.length > 0 ? (
        <ol className="ranking-list">
          {items.slice(0, 5).map((item, index) => (
            <li
              key={item.careerFamilyId}
              className="ranking-item"
              data-tone={item.confidence === "low" ? "neutral" : tone}
            >
              <Link
                className="ranking-item-link"
                to={`/career/${item.careerFamilyId}`}
              >
                <div className="ranking-item-head">
                  <span className="ranking-position">{index + 1}</span>
                  <div>
                    <p className="ranking-name">{item.careerFamilyName}</p>
                    <p className="ranking-meta">{item.dedupedJobCount} jobs</p>
                  </div>
                </div>
                <div className="ranking-metrics">
                  <span className="ranking-change">
                    {formatPercent(item.trendChangePct)}
                  </span>
                  <span className="ranking-salary">
                    Salary {formatPercent(item.salaryChangePct)}
                  </span>
                  {item.confidence === "low" ? (
                    <span className="confidence-badge">Low confidence</span>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          title="No ranking movement"
          copy="This window does not have enough movement to populate the leaderboard."
        />
      )}
    </section>
  );
}
