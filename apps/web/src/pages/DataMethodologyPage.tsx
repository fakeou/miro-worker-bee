import { Link } from "react-router-dom";

export function DataMethodologyPage() {
  return (
    <section className="page-card">
      <header className="page-header">
        <p className="page-kicker">Task 5 placeholder</p>
        <h2 className="page-title">Data Methodology</h2>
        <p className="page-copy">
          This page is a routing placeholder. Task 8 will replace it with the
          actual methodology narrative sourced from the generated JSON payload.
        </p>
      </header>

      <div className="placeholder-grid">
        <article className="placeholder-panel" data-span="7">
          <p className="placeholder-label">Coming next</p>
          <div className="chip-row">
            <span className="metric-chip">Formula summary</span>
            <span className="metric-chip">Confidence rules</span>
            <span className="metric-chip">Source notes</span>
          </div>
          <p className="placeholder-note">
            The route exists now so the shell, nav, and smoke test have a real
            destination without implementing the full page early.
          </p>
        </article>

        <aside className="placeholder-panel" data-span="5">
          <p className="placeholder-label">Navigation</p>
          <div className="route-links">
            <Link className="route-link" to="/">
              Return to overview
            </Link>
            <Link className="route-link" to="/career/frontend-engineer">
              Open sample detail route
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
