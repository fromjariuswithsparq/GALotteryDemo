// Traceability: GAL-33 (game detail page) · FR-6 · BR-4 · persona Walter.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import Balls from '../components/Balls.jsx';
import NotFoundPage from './NotFoundPage.jsx';
import { formatDrawDate, formatDrawTime, formatMoney, prizeText, scheduleText } from '../lib/format.js';

function howToPlay(g) {
  if (g.type === 'digits') {
    return [
      `Pick ${g.digits} digits, each from 0 to 9. You can repeat digits.`,
      `Match all ${g.digits} digits in exact order (a "straight" play) to win ${prizeText(g.tiers[0].prize)}.`,
      `Each play costs $${g.price}. Draws are ${scheduleText(g.schedule)}, so choose Midday or Evening.`,
    ];
  }
  const steps = [`Pick 5 different numbers from 1 to ${g.max}.`];
  if (g.bonus) steps.push(`Pick 1 ${g.bonus.name} from 1 to ${g.bonus.max}. It is drawn separately.`);
  steps.push(
    `Match ${g.bonus ? 'numbers and the Peach Ball' : '2 or more numbers'} to win. Match everything to win the jackpot, which grows every draw until someone wins.`,
    `Each play costs $${g.price}. Draws are ${scheduleText(g.schedule)}.`,
  );
  return steps;
}

export default function GameDetailPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    setState({ status: 'loading' });
    fetch(`/api/games/${slug}`)
      .then(async (res) => {
        if (res.status === 404) return setState({ status: 'missing' });
        if (!res.ok) throw new Error();
        const data = await res.json();
        return setState({ status: 'ready', game: data.game, draws: data.draws });
      })
      .catch(() => setState({ status: 'error' }));
  }, [slug]);

  if (state.status === 'missing') return <NotFoundPage />;
  if (state.status === 'loading') return <p role="status" className="status">Loading game…</p>;
  if (state.status === 'error') {
    return <p role="alert" className="status status-error">We couldn't load this game. Please try again.</p>;
  }

  const { game: g, draws } = state;
  return (
    <article className="game-detail">
      <p className="breadcrumb">
        <Link to="/games">All games</Link>
      </p>
      <h1>{g.name}</h1>
      <div className="detail-summary">
        <p>
          <strong>${g.price}</strong> per play
        </p>
        {g.currentJackpot ? (
          <p>
            Current jackpot <strong className="jackpot-inline">{formatMoney(g.currentJackpot)}</strong>
          </p>
        ) : (
          <p>
            Top prize <strong>{prizeText(g.tiers[0].prize)}</strong>
          </p>
        )}
        <p>
          Next draw <strong>{formatDrawTime(g.nextDraw.drawTime)}</strong>
          {g.nextDraw.drawName && ` (${g.nextDraw.drawName})`}
        </p>
      </div>

      <nav aria-label="On this page" className="section-nav">
        <a href="#how-to-play">How to Play</a>
        <a href="#odds">Odds &amp; Prizes</a>
        <a href="#recent">Recent Results</a>
        <a href="#play">Play</a>
      </nav>

      <section id="how-to-play" aria-labelledby="h-how">
        <h2 id="h-how">How to Play</h2>
        <ol>
          {howToPlay(g).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section id="odds" aria-labelledby="h-odds">
        <h2 id="h-odds">Odds &amp; Prizes</h2>
        <table className="odds-table">
          <caption className="sr-only">{g.name} prizes and odds</caption>
          <thead>
            <tr>
              <th scope="col">Match</th>
              <th scope="col">Prize</th>
              <th scope="col">Odds (1 in)</th>
            </tr>
          </thead>
          <tbody>
            {g.tiers.map((t) => (
              <tr key={t.id}>
                <th scope="row">{t.label}</th>
                <td>{prizeText(t.prize)}</td>
                <td>{t.odds.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="recent" aria-labelledby="h-recent">
        <h2 id="h-recent">Recent Results</h2>
        <ul className="recent-list">
          {draws.map((d) => (
            <li key={`${d.date}-${d.drawName ?? 'main'}`}>
              <p className="draw-meta">
                {formatDrawDate(d.date)}
                {d.drawName && ` · ${d.drawName}`}
              </p>
              <Balls draw={d} />
            </li>
          ))}
        </ul>
        <p>
          <Link to={`/results?game=${g.slug}`}>See all {g.name} results</Link>
        </p>
      </section>

      <section id="play" aria-labelledby="h-play">
        <h2 id="h-play">Play</h2>
        <p>Online play for {g.name} is coming soon (GAL-34).</p>
        <p>
          <Link to={`/check?game=${g.slug}`}>Already have a ticket? Check it</Link>
        </p>
      </section>
    </article>
  );
}
