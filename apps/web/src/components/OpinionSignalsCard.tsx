import type { OpinionSignalSnapshot } from "@career-trends/core";

interface OpinionSignalsCardProps {
  opinionSignals: OpinionSignalSnapshot;
}

export function OpinionSignalsCard({
  opinionSignals,
}: OpinionSignalsCardProps) {
  return (
    <section className="detail-panel" role="region" aria-label="Opinion signals">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer context</p>
          <h3 className="detail-panel-title">Opinion signals</h3>
        </div>
        <p className="detail-panel-copy">
          Imported discussion signals stay separate from the market score and
          are shown here as supporting context only.
        </p>
      </header>

      <div className="insight-meta-row">
        <span className="metric-chip">{opinionSignals.summaryWindow} summary</span>
        <span className="metric-chip">
          Sentiment {opinionSignals.sentimentLabel}
        </span>
        <span className="metric-chip">{opinionSignals.sampleSize} posts</span>
      </div>

      <div className="insight-grid">
        <section className="insight-group">
          <p className="placeholder-label">Top themes</p>
          {opinionSignals.topThemes.length > 0 ? (
            <ul className="skill-token-list">
              {opinionSignals.topThemes.map((theme) => (
                <li key={theme} className="skill-token">
                  {theme}
                </li>
              ))}
            </ul>
          ) : (
            <p className="detail-panel-copy">No recurring themes yet.</p>
          )}
        </section>

        <section className="insight-group">
          <p className="placeholder-label">Key signals</p>
          {opinionSignals.keySignals.length > 0 ? (
            <ul className="insight-bullet-list">
              {opinionSignals.keySignals.map((signal) => (
                <li key={signal}>{signal}</li>
              ))}
            </ul>
          ) : (
            <p className="detail-panel-copy">
              No supporting discussion signals yet.
            </p>
          )}
        </section>
      </div>

      <p className="detail-panel-copy">{opinionSignals.evidenceNote}</p>
    </section>
  );
}
