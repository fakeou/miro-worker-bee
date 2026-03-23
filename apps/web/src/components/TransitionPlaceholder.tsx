import type { AdjacentCareerFamily } from "@career-trends/core";
import { Link } from "react-router-dom";

interface TransitionPlaceholderProps {
  careerFamilyName: string;
  adjacentCareerFamilies: AdjacentCareerFamily[];
}

export function TransitionPlaceholder({
  careerFamilyName,
  adjacentCareerFamilies,
}: TransitionPlaceholderProps) {
  return (
    <section className="detail-panel detail-action-panel">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Action layer</p>
          <h3 className="detail-panel-title">Transition planning placeholder</h3>
        </div>
        <p className="detail-panel-copy">
          This section stays intentionally non-functional in V1. No resume
          upload, storage, parsing, or personalized analysis is implemented.
        </p>
      </header>

      <div className="transition-layout">
        <article className="transition-cta-card">
          <p className="placeholder-label">Visible CTA</p>
          <h4 className="transition-title">
            Compare your experience against the {careerFamilyName} market
          </h4>
          <p className="detail-panel-copy">
            The card is visible so the future action path is legible, but the
            workflow remains disabled for this release.
          </p>
          <button type="button" className="transition-button" disabled>
            Upload resume (coming later)
          </button>
        </article>

        <aside className="transition-adjacent">
          <p className="placeholder-label">Adjacent career families</p>
          <p className="detail-panel-copy">
            Explore related families while the transition tooling remains a
            strict placeholder.
          </p>
          <nav className="adjacent-links" aria-label="Adjacent career families">
            {adjacentCareerFamilies.map((career) => (
              <Link
                key={career.careerFamilyId}
                className="adjacent-link"
                to={`/career/${career.careerFamilyId}`}
              >
                {career.careerFamilyName}
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </section>
  );
}
