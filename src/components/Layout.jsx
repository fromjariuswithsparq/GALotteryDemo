import { NavLink, Outlet } from 'react-router';

export default function Layout() {
  return (
    <div className="layout">
      <header className="site-header">
        <NavLink to="/" className="brand">
          Lottery Demo
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Home
          </NavLink>
        </nav>
      </header>
      <main className="site-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>
          Demo application for testing and training purposes only. Not
          affiliated with, or endorsed by, any state lottery. No real wagers.
        </p>
      </footer>
    </div>
  );
}
