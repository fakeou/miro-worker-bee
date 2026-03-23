import type { TrendSeriesPoint } from "@career-trends/core";

interface TrendChartProps {
  trendSeries: TrendSeriesPoint[];
}

function formatPercent(value: number | null) {
  if (value === null) {
    return "N/A";
  }

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatTrendIndex(value: number) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}

export function TrendChart({ trendSeries }: TrendChartProps) {
  const width = 360;
  const height = 180;
  const padding = 20;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  const values = trendSeries.map((point) => point.trendIndex);
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  const range = maxValue - minValue || 1;
  const stepX =
    trendSeries.length > 1 ? innerWidth / (trendSeries.length - 1) : innerWidth / 2;

  const points = trendSeries.map((point, index) => {
    const x = padding + stepX * index;
    const y = padding + ((maxValue - point.trendIndex) / range) * innerHeight;

    return {
      ...point,
      x,
      y,
    };
  });

  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
  const baselineY = padding + ((maxValue - 0) / range) * innerHeight;

  return (
    <section className="detail-panel detail-chart-panel" role="region" aria-label="Trend chart">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer</p>
          <h3 className="detail-panel-title">Trend chart</h3>
        </div>
        <p className="detail-panel-copy">
          A simplified, deterministic view of trend index movement across the
          current 7d, 30d, and 90d checkpoints.
        </p>
      </header>

      <div className="detail-chart-frame">
        <svg
          className="detail-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
        >
          <line
            x1={padding}
            x2={width - padding}
            y1={baselineY}
            y2={baselineY}
            className="detail-chart-baseline"
          />
          <polyline
            fill="none"
            points={polyline}
            className="detail-chart-line"
          />

          {points.map((point) => (
            <g key={point.label}>
              <circle
                cx={point.x}
                cy={point.y}
                r="5"
                className="detail-chart-point"
              />
              <text
                x={point.x}
                y={height - 4}
                textAnchor="middle"
                className="detail-chart-label"
              >
                {point.label}
              </text>
            </g>
          ))}
        </svg>

        <ol className="detail-chart-meta">
          {trendSeries.map((point) => (
            <li key={point.label} className="detail-chart-meta-item">
              <span className="code-pill">{point.label}</span>
              <span>Trend index {formatTrendIndex(point.trendIndex)}</span>
              <span>{point.dedupedJobCount} jobs</span>
              <span>Salary {formatPercent(point.salaryChangePct)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
