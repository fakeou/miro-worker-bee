import type { SubroleCluster } from "@career-trends/core";

interface SubroleListProps {
  subroleClusters: SubroleCluster[];
}

function formatInteger(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function SubroleList({ subroleClusters }: SubroleListProps) {
  return (
    <section className="detail-panel" role="region" aria-label="Subrole list">
      <header className="detail-panel-header">
        <div>
          <p className="placeholder-label">Market layer</p>
          <h3 className="detail-panel-title">Subrole list</h3>
        </div>
        <p className="detail-panel-copy">
          The highest-signal job-title clusters currently mapped into this
          career family.
        </p>
      </header>

      <ul className="subrole-list">
        {subroleClusters.map((cluster) => (
          <li key={cluster.name} className="subrole-item">
            <span className="subrole-name">{cluster.name}</span>
            <span className="subrole-count">{formatInteger(cluster.jobCount)} jobs</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
