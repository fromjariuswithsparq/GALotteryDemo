// Traceability: GAL-27 (games and draws read API) · AD-2 · ADR §4 · NFR-5 (DEMO_NOW 2026-12-11T17:00Z).
import { test, expect } from '../fixtures/index.js';

const SLUGS = ['peach-pick-3', 'peach-pick-4', 'grove-5', 'big-peach-jackpot'];

test.describe('GET /api/games', { tag: ['@api'] }, () => {
  test('lists all four games with pricing, odds, jackpot and draws', async ({ request }) => {
    const res = await request.get('/api/games');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.asOf).toBe('2026-12-11T17:00:00.000Z');
    expect(body.games.map((g) => g.slug)).toEqual(SLUGS);
    for (const g of body.games) {
      expect(g).toMatchObject({ name: expect.any(String), price: expect.any(Number) });
      expect(g.tiers.every((t) => Number.isInteger(t.odds))).toBe(true);
      expect(g.latestDraw.drawTime < body.asOf).toBe(true);
      expect(g.nextDraw.drawTime > body.asOf).toBe(true);
    }
    const big = body.games.find((g) => g.slug === 'big-peach-jackpot');
    expect(big.currentJackpot).toBeGreaterThanOrEqual(10_000_000);
    expect(big.latestDraw.date).toBe('2026-12-08');
  });
});

test.describe('GET /api/games/:slug', { tag: ['@api'] }, () => {
  test('returns one game with its last 5 draws, newest first', async ({ request }) => {
    const res = await request.get('/api/games/grove-5');
    expect(res.status()).toBe(200);
    const { game, draws } = await res.json();
    expect(game.slug).toBe('grove-5');
    expect(draws.map((d) => d.date)).toEqual(['2026-12-10', '2026-12-09', '2026-12-08', '2026-12-07', '2026-12-06']);
  });

  test('returns a JSON 404 for an unknown game', async ({ request }) => {
    const res = await request.get('/api/games/powerball');
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ error: 'Unknown game: powerball' });
  });
});

test.describe('GET /api/draws', { tag: ['@api', '@FR-2', '@FR-4'] }, () => {
  test('defaults to the last 7 days, newest first', async ({ request }) => {
    const { from, to, draws } = await (await request.get('/api/draws')).json();
    expect([from, to]).toEqual(['2026-12-05', '2026-12-11']);
    const times = draws.map((d) => d.drawTime);
    expect(times).toEqual([...times].sort().reverse());
    // 2 Pick games × 2 draws × 6 days + Grove 5 × 6 + Big Peach (Dec 8) = 31
    expect(draws).toHaveLength(31);
  });

  test('filters by game and date', async ({ request }) => {
    const { draws } = await (await request.get('/api/draws?game=peach-pick-3&date=2026-12-10')).json();
    expect(draws.map((d) => d.drawName)).toEqual(['Evening', 'Midday']);
  });

  test('is deterministic across calls', async ({ request }) => {
    const a = await (await request.get('/api/draws?game=grove-5&date=2026-12-01')).json();
    const b = await (await request.get('/api/draws?game=grove-5&date=2026-12-01')).json();
    expect(a.draws).toEqual(b.draws);
  });

  for (const [name, query, message] of [
    ['an unknown game', 'game=mega', 'Unknown game: mega'],
    ['a malformed date', 'date=12/10/2026', 'Dates must be real dates in YYYY-MM-DD format.'],
    ['an impossible date', 'date=2026-02-30', 'Dates must be real dates in YYYY-MM-DD format.'],
    ['a future date', 'date=2026-12-12', 'That date is in the future. No draws yet.'],
    ['a reversed range', 'from=2026-12-10&to=2026-12-01', 'The start date must be before the end date.'],
    ['a range over 31 days', 'from=2026-10-01&to=2026-12-10', 'Choose a range of 31 days or less.'],
  ]) {
    test(`returns 400 for ${name}`, async ({ request }) => {
      const res = await request.get(`/api/draws?${query}`);
      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual({ error: message, asOf: '2026-12-11T17:00:00.000Z' });
    });
  }
});
