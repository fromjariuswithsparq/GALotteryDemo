// Traceability: GAL-32 (games list page) · FR-5 · BR-4.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { formatMoney, prizeText, scheduleText } from '../lib/format.js';

export default function GamesPage() {
  const [state, setState] = useState({ status: 'loading', games: [] });

  useEffect(() => {
    fetch('/api/games')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
      .then((data) => setState({ status: 'ready', games: data.games }))
      .catch(() => setState({ status: 'error', games: [] }));
  }, []);

  return (
    <>
      <h1>Games</h1>
      <p>Compare every Peach Grove game: price, draw times and prizes.</p>
      {state.status === 'loading' && <p role="status" className="status">Loading games…</p>}
      {state.status === 'error' && (
        <p role="alert" className="status status-error">We couldn't load the games. Please try again.</p>
      )}
      {state.status === 'ready' && (
        <ul className="game-cards catalog">
          {state.games.map((g) => (
            <li key={g.slug} className="game-card" data-testid={`catalog-${g.slug}`}>
              <h2>{g.name}</h2>
              <dl className="facts">
                <div>
                  <dt>Price</dt>
                  <dd>${g.price} per play</dd>
                </div>
                <div>
                  <dt>Draws</dt>
                  <dd>{scheduleText(g.schedule)}</dd>
                </div>
                <div>
                  <dt>{g.currentJackpot ? 'Current jackpot' : 'Top prize'}</dt>
                  <dd className="facts-prize">
                    {g.currentJackpot ? formatMoney(g.currentJackpot) : prizeText(g.tiers[0].prize)}
                  </dd>
                </div>
              </dl>
              <Link className="btn btn-primary" to={`/games/${g.slug}`}>
                How to play {g.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
