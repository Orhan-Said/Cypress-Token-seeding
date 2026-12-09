import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { Logo } from "./Logo";
import { UserMenu } from "./UserMenu";

const NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/settings", label: "Settings", end: false },
];

/** Sidebar, top bar and the page. On narrow screens the sidebar is a drawer. */
export function AppShell() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setNavOpen(false), [location.pathname]);

  return (
    <div className={navOpen ? "shell shell--nav-open" : "shell"}>
      <aside className="sidebar" id="sidebar" aria-label="Main navigation">
        <div className="sidebar__brand">
          <Logo />
          <span>Mosswork</span>
        </div>
        <nav className="sidebar__nav" data-testid="main-nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="sidebar__link">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar__workspace">Product team workspace</p>
      </aside>
      <div className="shell__scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />
      <div className="shell__main">
        <header className="topbar">
          <button
            type="button"
            className="topbar__menu"
            aria-label={navOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={navOpen}
            aria-controls="sidebar"
            data-testid="nav-toggle"
            onClick={() => setNavOpen((value) => !value)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <div className="topbar__brand">
            <Logo />
            <span>Mosswork</span>
          </div>
          <div className="topbar__spacer" />
          <UserMenu />
        </header>
        <main className="page" id="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
