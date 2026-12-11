// Traceability: no GAL work item yet. Scaffold smoke test for the Vite
// modernization; re-link to the GAL story once one is created.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect } from 'vitest';
import App from './App.jsx';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  it('renders the home page at /', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Lottery Demo' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('renders the not-found page for an unknown route', () => {
    renderAt('/does-not-exist');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('shows the not-affiliated disclaimer on every page', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      /not affiliated with/i,
    );
  });
});
