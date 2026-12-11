import express from 'express';
import { GAMES, evaluate, getGame, validatePicks, withOdds } from './domain/games.js';
import { addDays, etDate, isIsoDate, now } from './domain/clock.js';
import { drawsBetween, latestDraws, nextDraw, slotsOn } from './domain/draws.js';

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

  // Traceability: GAL-30 (ticket check API) · FR-9, FR-10 · BR-3 · AD-4.
  // The server checks the ticket against the seeded draw so results can't be faked in the browser.
  router.post('/check', (req, res) => {
    const at = now();
    const { game: slug, date, drawName = null, numbers, bonus } = req.body ?? {};
    const details = [];
    const game = getGame(String(slug ?? ''));
    if (!game) details.push({ field: 'game', message: 'Choose a game.' });
    if (!isIsoDate(date)) details.push({ field: 'date', message: 'Enter a draw date.' });
    if (game?.type === 'digits' && !['Midday', 'Evening'].includes(drawName)) {
      details.push({ field: 'drawName', message: 'Choose Midday or Evening.' });
    }
    if (game) {
      const picks = { numbers, bonus: game.bonus ? bonus : undefined };
      for (const message of validatePicks(game, picks).errors) {
        details.push({ field: message.startsWith('Peach Ball') ? 'bonus' : 'numbers', message });
      }
    }
    if (details.length) return res.status(400).json({ error: 'Please fix the ticket details.', details });

    if (date > etDate(at)) return res.status(409).json({ error: 'Results not available yet. That draw is in the future.' });
    const slots = slotsOn(game, date);
    const slot = slots.find((s) => s.drawName === (game.type === 'digits' ? drawName : null));
    if (!slot) return res.status(404).json({ error: `No ${game.name} draw on that date.` });
    if (slot.instant > at) return res.status(409).json({ error: 'Results not available yet. That draw has not happened.' });

    const draw = drawsBetween(game, date, date, at).find((d) => d.drawName === slot.drawName);
    const result = evaluate(game, { numbers, bonus }, draw);
    const tier = game.tiers.find((t) => t.id === result.tier);
    return res.json({
      draw,
      matches: result.matched,
      bonusMatched: result.bonusMatched,
      tier: result.tier,
      tierLabel: tier?.label ?? null,
      prize: result.prize,
    });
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
