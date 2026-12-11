// Traceability: GAL-17 (Peach Grove app shell) · FR-21, FR-22 · NFR-1, NFR-2, NFR-7.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

const NAV = [
  { to: '/games', label: 'Games' },
  { to: '/results', label: 'Results' },
  { to: '/check', label: 'Check My Ticket' },
];

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className="layout">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="Peach Grove Lottery home">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">
            Peach Grove <span className="brand-sub">Lottery</span>
          </span>
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          Menu
        </button>
        <nav id="main-nav" aria-label="Main" className={menuOpen ? 'open' : undefined}>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/cart" aria-label="Cart, 0 items">
            Cart <span className="badge" aria-hidden="true">0</span>
          </NavLink>
          <NavLink to="/sign-in" className="nav-signin">
            Sign in
          </NavLink>
        </nav>
      </header>
      <main id="main" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>
          <Link to="/play-responsibly">Play responsibly</Link>. Must be 18 or older. Help is
          available 24/7: call or text 1-800-GAMBLER.
        </p>
        <p className="disclaimer">
          Peach Grove Lottery is a fictional demo for testing and training. Not affiliated with, or
          endorsed by, any state lottery. No real money, no real wagers.
        </p>
      </footer>
    </div>
  );
}
