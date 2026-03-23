import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <section className="page-card">
      <header className="page-header">
        <p className="page-kicker">Task 5 placeholder</p>
        <h2 className="page-title">Homepage shell</h2>
        <p className="page-copy">
          This route is intentionally thin. Task 6 will replace it with the
          real treemap, rankings, search, and time-range controls.
        </p>
      </header>

      <div className="placeholder-grid">
        <article className="placeholder-panel" data-span="7">
          <p className="placeholder-label">Reserved for</p>
          <div className="chip-row">
            <span className="metric-chip">Treemap board</span>
            <span className="metric-chip">Time range switcher</span>
            <span className="metric-chip">Search and filter</span>
          </div>
          <p className="placeholder-note">
            The app shell already exposes the public routes and styling hooks
            those components will plug into next.
          </p>
        </article>

        <aside className="placeholder-panel" data-span="5">
          <p className="placeholder-label">Route checks</p>
          <div className="route-links">
            <Link className="route-link" to="/career/frontend-engineer">
              Open sample career route
            </Link>
            <Link className="route-link" to="/methodology">
              View methodology route
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
