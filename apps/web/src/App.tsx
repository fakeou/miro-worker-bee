import { NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", label: "Overview", end: true },
  { to: "/methodology", label: "Methodology" },
];

export function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <p className="brand-kicker">Reference dashboard</p>
          <div className="brand-row">
            <span className="brand-mark" aria-hidden="true">
              CT
            </span>
            <div>
              <h1 className="brand-title">Career Trends</h1>
              <p className="brand-subtitle">
                Routing shell and placeholders for the reference app.
              </p>
            </div>
          </div>
        </div>

        <nav className="shell-nav" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "shell-link is-active" : "shell-link"
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
