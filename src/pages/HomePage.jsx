// Traceability: GAL-28 (home: latest results, jackpots, next draw) · FR-1, FR-3 · BR-1 · persona Khiana.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Balls from '../components/Balls.jsx';
import { formatDrawDate, formatDrawTime, formatMoney } from '../lib/format.js';

const HERO_GAMES = ['big-peach-jackpot', 'grove-5'];

export default function HomePage() {
  const [state, setState] = useState({ status: 'loading', games: [] });

  useEffect(() => {
    let active = true;
    fetch('/api/games')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.statusText))))
      .then((data) => active && setState({ status: 'ready', games: data.games }))
      .catch(() => active && setState({ status: 'error', games: [] }));
    return () => {
      active = false;
    };
  }, []);

  const heroGames = HERO_GAMES.map((slug) => state.games.find((g) => g.slug === slug)).filter(Boolean);

  return (
    <>
      <h1 className="sr-only">Peach Grove Lottery: jackpots and latest results</h1>
      {state.status === 'loading' && (
        <p role="status" className="status">
          Loading the latest results…
        </p>
      )}
      {state.status === 'error' && (
        <p role="alert" className="status status-error">
          We couldn't load the latest results. Please try again in a moment.
        </p>
      )}
      {state.status === 'ready' && (
        <>
          <section className="jackpot-hero" aria-labelledby="jackpots-heading">
            <h2 id="jackpots-heading">Current jackpots</h2>
            <div className="jackpot-grid">
              {heroGames.map((g) => (
                <div className="jackpot" key={g.slug} data-testid={`jackpot-${g.slug}`}>
                  <p className="jackpot-game">{g.name}</p>
                  <p className="jackpot-amount">{formatMoney(g.currentJackpot)}</p>
                  <p className="jackpot-next">Next draw {formatDrawTime(g.nextDraw.drawTime)}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="latest-heading">
            <h2 id="latest-heading">Latest results</h2>
            <ul className="game-cards">
              {state.games.map((g) => (
                <li key={g.slug} className="game-card" data-testid={`game-card-${g.slug}`}>
                  <h3>{g.name}</h3>
                  {g.latestDraw ? (
                    <>
                      <p className="draw-meta">
                        {formatDrawDate(g.latestDraw.date)}
                        {g.latestDraw.drawName && ` · ${g.latestDraw.drawName}`}
                      </p>
                      <Balls draw={g.latestDraw} />
                    </>
                  ) : (
                    <p>No draws yet.</p>
                  )}
                  <p className="next-draw">
                    Next draw: {formatDrawTime(g.nextDraw.drawTime)}
                    {g.nextDraw.drawName && ` (${g.nextDraw.drawName})`}
                  </p>
                  <div className="card-links">
                    <Link to={`/games/${g.slug}`}>About {g.name}</Link>
                    <Link to={`/check?game=${g.slug}`}>
                      Check my ticket<span className="sr-only"> for {g.name}</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
