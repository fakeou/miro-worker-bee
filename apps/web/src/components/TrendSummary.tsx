import type { CareerSummary } from "@career-trends/core";

interface TrendSummaryProps {
  summary: CareerSummary;
  updatedAt: string;
}

function formatPercent(value: number | null) {
  if (value === null) {
    return "N/A";
  }

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function TrendSummary({ summary, updatedAt }: TrendSummaryProps) {
  const metrics = [
    {
      label: "30d trend change",
      value: formatPercent(summary.trendChangePct),
    },
    {
      label: "Deduplicated job count",
      value: formatInteger(summary.dedupedJobCount),
    },
    {
      label: "Salary change",
      value: formatPercent(summary.salaryChangePct),
    },
    {
      label: "Sample size",
      value: formatInteger(summary.sampleSize),
    },
    {
      label: "Updated",
      value: formatUpdatedAt(updatedAt),
    },
  ];

  return (
    <section className="detail-panel detail-summary-panel">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer</p>
          <h3 className="detail-panel-title">Current market snapshot</h3>
        </div>
        <div className="chip-row">
          <span className="metric-chip">Confidence {summary.confidence}</span>
        </div>
      </header>

      <dl className="detail-summary-grid">
        {metrics.map((metric) => (
          <div key={metric.label} className="detail-metric-card">
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
