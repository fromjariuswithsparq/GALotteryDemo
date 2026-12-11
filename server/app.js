import express from 'express';
import { GAMES, getGame, withOdds } from './domain/games.js';
import { addDays, etDate, isIsoDate, now } from './domain/clock.js';
import { drawsBetween, latestDraws, nextDraw } from './domain/draws.js';

const MAX_RANGE_DAYS = 31;

function gameSummary(game, at) {
  const { schedule, ...rest } = withOdds(game);
  const next = nextDraw(game, at);
  return {
    ...rest,
    schedule,
    currentJackpot: next?.jackpot ?? null,
    latestDraw: latestDraws(game, 1, at)[0] ?? null,
    nextDraw: next,
  };
}

// API routes live here, separate from Vite/static serving, so they can be
// tested without starting a dev server. Secrets from .env are read only on
// the server (process.env) and must never be sent to the client.
export function createApiRouter() {
  const router = express.Router();

  router.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Traceability: GAL-27 (games and draws read API) · AD-2 · ADR §4.
  router.get('/games', (req, res) => {
    const at = now();
    res.json({ asOf: at.toISOString(), games: GAMES.map((g) => gameSummary(g, at)) });
  });

  router.get('/games/:slug', (req, res) => {
    const game = getGame(req.params.slug);
    if (!game) return res.status(404).json({ error: `Unknown game: ${req.params.slug}` });
    const at = now();
    return res.json({
      asOf: at.toISOString(),
      game: gameSummary(game, at),
      draws: latestDraws(game, 5, at),
    });
  });

  router.get('/draws', (req, res) => {
    const at = now();
    const today = etDate(at);
    const asOf = at.toISOString();
    // Errors carry asOf too, so clients can still bound date pickers.
    const bad = (error) => res.status(400).json({ error, asOf });
    const { game: slug, date } = req.query;
    let { from, to } = req.query;

    let games = GAMES;
    if (slug) {
      const game = getGame(String(slug));
      if (!game) return bad(`Unknown game: ${slug}`);
      games = [game];
    }

    if (date !== undefined) {
      from = date;
      to = date;
    } else {
      to = to ?? today;
      from = from ?? addDays(to, -6);
    }
    for (const value of [from, to]) {
      if (!isIsoDate(value)) {
        return bad('Dates must be real dates in YYYY-MM-DD format.');
      }
      if (value > today) {
        return bad('That date is in the future. No draws yet.');
      }
    }
    if (from > to) return bad('The start date must be before the end date.');
    if (addDays(from, MAX_RANGE_DAYS - 1) < to) {
      return bad(`Choose a range of ${MAX_RANGE_DAYS} days or less.`);
    }

    const draws = games
      .flatMap((g) => drawsBetween(g, from, to, at))
      .sort((a, b) => b.drawTime.localeCompare(a.drawTime));
    return res.json({ asOf, from, to, draws });
  });

  // Unknown /api paths return JSON 404 instead of falling through to the SPA.
  router.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return router;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/api', createApiRouter());
  return app;
}
