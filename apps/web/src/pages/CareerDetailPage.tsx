import { Link, useParams } from "react-router-dom";

function formatCareerLabel(careerId: string) {
  return careerId
    .split("-")
    .filter(Boolean)
    .map((segment) => segment[0]?.toUpperCase() + segment.slice(1))
    .join(" ");
}

export function CareerDetailPage() {
  const { careerId = "unknown-career" } = useParams();

  return (
    <section className="page-card">
      <header className="page-header">
        <p className="page-kicker">Task 5 placeholder</p>
        <h2 className="page-title">Career detail shell</h2>
        <p className="page-copy">
          This route confirms `/career/:careerId` is wired. Task 7 will replace
          it with the real metrics, charts, and adjacent-career modules.
        </p>
      </header>

      <div className="placeholder-grid">
        <article className="placeholder-panel" data-span="7">
          <p className="placeholder-label">Selected route param</p>
          <span className="code-pill">{careerId}</span>
          <p className="placeholder-note">
            Placeholder label: {formatCareerLabel(careerId)}.
          </p>
        </article>

        <aside className="placeholder-panel" data-span="5">
          <p className="placeholder-label">Navigation</p>
          <div className="route-links">
            <Link className="route-link" to="/">
              Back to homepage
            </Link>
            <Link className="route-link" to="/methodology">
              Read methodology
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
