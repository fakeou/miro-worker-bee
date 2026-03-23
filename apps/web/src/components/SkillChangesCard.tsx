import type { SkillChanges } from "@career-trends/core";

interface SkillChangesCardProps {
  skillChanges: SkillChanges;
}

const emptyCopy = "No directional changes yet.";

export function SkillChangesCard({ skillChanges }: SkillChangesCardProps) {
  const groups = [
    {
      title: "Rising",
      items: skillChanges.rising,
    },
    {
      title: "Falling",
      items: skillChanges.falling,
    },
    {
      title: "Fastest changing",
      items: skillChanges.fastestChanging,
    },
  ];

  return (
    <section
      className="detail-panel"
      role="region"
      aria-label="Skill-change summary"
    >
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer</p>
          <h3 className="detail-panel-title">Skill-change summary</h3>
        </div>
        <p className="detail-panel-copy">
          Directional skill shifts are shown as a compact readout instead of a
          personalized recommendation engine.
        </p>
      </header>

      <div className="skill-changes-grid">
        {groups.map((group) => (
          <section key={group.title} className="skill-group">
            <p className="placeholder-label">{group.title}</p>
            {group.items.length > 0 ? (
              <ul className="skill-token-list">
                {group.items.map((item) => (
                  <li key={item} className="skill-token">
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="detail-panel-copy">{emptyCopy}</p>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}
