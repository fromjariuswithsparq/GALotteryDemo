// @vitest-environment node
// Traceability: GAL-26 (deterministic seeded draws and DEMO_NOW clock) · AD-3 · NFR-5.
import { afterEach, describe, it, expect } from 'vitest';
import { getGame, validatePicks } from './games.js';
import { etDate, etToInstant, now } from './clock.js';
import { drawsBetween, jackpotFor, latestDraws, nextDraw } from './draws.js';

const DEMO_NOW = new Date('2026-12-11T17:00:00Z'); // Fri 12:00 PM ET
const pick3 = getGame('peach-pick-3');
const grove = getGame('grove-5');
const big = getGame('big-peach-jackpot');

afterEach(() => {
  delete process.env.DEMO_NOW;
});

describe('clock', () => {
  it('DEMO_NOW pins now()', () => {
    process.env.DEMO_NOW = '2026-12-11T17:00:00Z';
    expect(now().toISOString()).toBe('2026-12-11T17:00:00.000Z');
  });

  it('converts Eastern wall-clock time across DST', () => {
    expect(etToInstant('2026-07-01', '23:34').toISOString()).toBe('2026-07-02T03:34:00.000Z'); // EDT
    expect(etToInstant('2026-12-10', '23:34').toISOString()).toBe('2026-12-11T04:34:00.000Z'); // EST
  });

  it('uses the Eastern calendar date', () => {
    expect(etDate(new Date('2026-12-11T03:00:00Z'))).toBe('2026-12-10');
  });
});

describe('draw generation', () => {
  it('is deterministic for the same game, date and draw', () => {
    const a = drawsBetween(grove, '2026-12-01', '2026-12-10', DEMO_NOW);
    const b = drawsBetween(grove, '2026-12-01', '2026-12-10', DEMO_NOW);
    expect(a).toEqual(b);
    expect(a).toHaveLength(10);
  });

  it('produces valid numbers', () => {
    for (const game of [pick3, grove, big]) {
      for (const d of drawsBetween(game, '2026-11-12', '2026-12-10', DEMO_NOW)) {
        expect(validatePicks(game, { numbers: d.numbers, bonus: d.bonus ?? undefined }).valid).toBe(true);
      }
    }
  });

  it('never generates future draws', () => {
    const today = drawsBetween(pick3, '2026-12-11', '2026-12-11', DEMO_NOW);
    expect(today).toEqual([]); // Midday 12:29 PM has not happened at 12:00 PM ET
    const later = drawsBetween(pick3, '2026-12-11', '2026-12-11', new Date('2026-12-11T17:30:00Z'));
    expect(later.map((d) => d.drawName)).toEqual(['Midday']);
  });

  it('runs Big Peach Jackpot on Tuesday and Friday only', () => {
    const draws = drawsBetween(big, '2026-11-29', '2026-12-10', DEMO_NOW);
    expect(draws.map((d) => d.date)).toEqual(['2026-12-08', '2026-12-04', '2026-12-01']);
  });

  it('latest and next draws straddle DEMO_NOW', () => {
    expect(latestDraws(pick3, 2, DEMO_NOW).map((d) => `${d.date} ${d.drawName}`)).toEqual([
      '2026-12-10 Evening',
      '2026-12-10 Midday',
    ]);
    expect(nextDraw(pick3, DEMO_NOW)).toMatchObject({ date: '2026-12-11', drawName: 'Midday' });
    expect(nextDraw(big, DEMO_NOW)).toMatchObject({ date: '2026-12-11', drawTime: '2026-12-12T04:00:00.000Z' });
  });
});

describe('rolling jackpot', () => {
  it('grows each draw and resets after a seeded win', () => {
    const { start, increment, cycle } = grove.jackpot;
    expect(jackpotFor(grove, '2026-01-01')).toEqual({ amount: start, won: false });
    expect(jackpotFor(grove, '2026-01-02').amount).toBe(start + increment);
    const winDay = `2026-01-${String(cycle).padStart(2, '0')}`;
    expect(jackpotFor(grove, winDay)).toEqual({ amount: start + increment * (cycle - 1), won: true });
    expect(jackpotFor(grove, `2026-01-${String(cycle + 1).padStart(2, '0')}`).amount).toBe(start);
  });

  it('has no jackpot for fixed-prize games', () => {
    expect(jackpotFor(pick3, '2026-12-10')).toBeNull();
  });
});
