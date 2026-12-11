// Traceability: GAL-29 (results with game and date filters) · FR-2, FR-3, FR-4 · BR-2 · persona Betty.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Balls from '../components/Balls.jsx';
import { etToday, formatDrawDate } from '../lib/format.js';

const GAME_OPTIONS = [
  { slug: '', name: 'All games' },
  { slug: 'peach-pick-3', name: 'Peach Pick 3' },
  { slug: 'peach-pick-4', name: 'Peach Pick 4' },
  { slug: 'grove-5', name: 'Grove 5' },
  { slug: 'big-peach-jackpot', name: 'Big Peach Jackpot' },
];

export default function ResultsPage() {
  const [params, setParams] = useSearchParams();
  const game = params.get('game') ?? '';
  const date = params.get('date') ?? '';
  const [state, setState] = useState({ status: 'loading', draws: [], error: null, asOf: null });

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (game) query.set('game', game);
    if (date) query.set('date', date);
    setState((s) => ({ ...s, status: 'loading', error: null }));
    fetch(`/api/draws?${query}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok) setState({ status: 'ready', draws: body.draws, error: null, asOf: body.asOf });
        else setState((s) => ({ status: 'error', draws: [], error: body.error ?? 'Something went wrong.', asOf: body.asOf ?? s.asOf }));
      })
      .catch(() => active && setState((s) => ({ ...s, status: 'error', draws: [], error: "We couldn't load results." })));
    return () => {
      active = false;
    };
  }, [game, date]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  const maxDate = state.asOf ? etToday(state.asOf) : undefined;

  return (
    <>
      <h1>Winning numbers</h1>
      <form className="filters" aria-label="Filter results" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="filter-game">Game</label>
          <select id="filter-game" value={game} onChange={(e) => update('game', e.target.value)}>
            {GAME_OPTIONS.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filter-date">Draw date</label>
          <input
            id="filter-date"
            type="date"
            value={date}
            max={maxDate}
            onChange={(e) => update('date', e.target.value)}
          />
        </div>
        {date && (
          <button type="button" className="btn" onClick={() => update('date', '')}>
            Show last 7 days
          </button>
        )}
      </form>

      <p className="results-scope" aria-live="polite">
        {date ? `Showing draws on ${formatDrawDate(date)}` : 'Showing the last 7 days, newest first'}
      </p>

      {state.status === 'loading' && (
        <p role="status" className="status">
          Loading results…
        </p>
      )}
      {state.status === 'error' && (
        <p role="alert" className="status status-error">
          {state.error}
        </p>
      )}
      {state.status === 'ready' && state.draws.length === 0 && (
        <p role="status" className="status">
          No draws found.
        </p>
      )}
      {state.status === 'ready' && state.draws.length > 0 && (
        <table className="results-table">
          <caption className="sr-only">Draw results</caption>
          <thead>
            <tr>
              <th scope="col">Game</th>
              <th scope="col">Date</th>
              <th scope="col">Draw</th>
              <th scope="col">Winning numbers</th>
            </tr>
          </thead>
          <tbody>
            {state.draws.map((d) => (
              <tr key={`${d.game}-${d.date}-${d.drawName ?? 'main'}`} data-testid="result-row">
                <td>{d.gameName}</td>
                <td>{formatDrawDate(d.date)}</td>
                <td>{d.drawName ?? 'Nightly'}</td>
                <td>
                  <Balls draw={d} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
