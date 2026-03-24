import type { CareerAgentInsight } from "@career-trends/core";

interface AgentInsightsCardProps {
  agentInsights: CareerAgentInsight;
}

export function AgentInsightsCard({
  agentInsights,
}: AgentInsightsCardProps) {
  return (
    <section className="detail-panel" role="region" aria-label="Agent insights">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer context</p>
          <h3 className="detail-panel-title">Agent insights</h3>
        </div>
        <p className="detail-panel-copy">
          Deterministic offline summaries help explain the market picture
          without replacing the underlying metrics.
        </p>
      </header>

      <div className="insight-copy-stack">
        <div>
          <p className="placeholder-label">Market summary</p>
          <p className="detail-panel-copy">{agentInsights.marketSummary}</p>
        </div>

        <div>
          <p className="placeholder-label">Opinion summary</p>
          <p className="detail-panel-copy">{agentInsights.opinionSummary}</p>
        </div>
      </div>

      <div className="insight-grid">
        <section className="insight-group">
          <p className="placeholder-label">Risk flags</p>
          {agentInsights.riskFlags.length > 0 ? (
            <ul className="insight-bullet-list">
              {agentInsights.riskFlags.map((flag) => (
                <li key={flag}>{flag}</li>
              ))}
            </ul>
          ) : (
            <p className="detail-panel-copy">No structural risk flags yet.</p>
          )}
        </section>

        <section className="insight-group">
          <p className="placeholder-label">Transition hints</p>
          {agentInsights.transitionHints.length > 0 ? (
            <ul className="insight-bullet-list">
              {agentInsights.transitionHints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          ) : (
            <p className="detail-panel-copy">No transition hints yet.</p>
          )}
        </section>
      </div>

      <p className="detail-panel-copy">{agentInsights.confidenceExplanation}</p>
    </section>
  );
}
