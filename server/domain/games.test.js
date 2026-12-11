// @vitest-environment node
// Traceability: GAL-25 (game definitions, prize tiers and odds) · AD-4 · PRD §2.1.
import { describe, it, expect } from 'vitest';
import { GAMES, JACKPOT, evaluate, getGame, quickPick, tierOdds, validatePicks } from './games.js';
import { seededRng } from './draws.js';

const pick3 = getGame('peach-pick-3');
const pick4 = getGame('peach-pick-4');
const grove = getGame('grove-5');
const big = getGame('big-peach-jackpot');

describe('game definitions', () => {
  it('defines the four MVP games with prices', () => {
    expect(GAMES.map((g) => [g.slug, g.price])).toEqual([
      ['peach-pick-3', 1],
      ['peach-pick-4', 1],
      ['grove-5', 1],
      ['big-peach-jackpot', 2],
    ]);
  });

  it('returns null for an unknown slug', () => {
    expect(getGame('nope')).toBeNull();
  });
});

describe('odds match the PRD tables', () => {
  const oddsOf = (game) => Object.fromEntries(game.tiers.map((t) => [t.id, tierOdds(game, t)]));

  it('Pick 3 and Pick 4', () => {
    expect(oddsOf(pick3)).toEqual({ straight: 1000 });
    expect(oddsOf(pick4)).toEqual({ straight: 10000 });
  });

  it('Grove 5', () => {
    expect(oddsOf(grove)).toEqual({ m5: 850668, m4: 4598, m3: 128, m2: 11 });
  });

  it('Big Peach Jackpot', () => {
    expect(oddsOf(big)).toEqual({
      m5b: 109230240,
      m5: 5748960,
      m4b: 397201,
      m4: 20905,
      m3b: 7356,
      m3: 387,
      m2b: 416,
      m1b: 64,
      m0b: 31,
    });
  });
});

describe('validatePicks', () => {
  it('accepts valid picks for every game', () => {
    expect(validatePicks(pick3, { numbers: [0, 0, 9] }).valid).toBe(true);
    expect(validatePicks(pick4, { numbers: [1, 2, 3, 4] }).valid).toBe(true);
    expect(validatePicks(grove, { numbers: [1, 2, 3, 4, 42] }).valid).toBe(true);
    expect(validatePicks(big, { numbers: [1, 2, 3, 4, 60], bonus: 20 }).valid).toBe(true);
  });

  it.each([
    ['wrong digit count', pick3, { numbers: [1, 2] }, 'Pick exactly 3 digits.'],
    ['digit out of range', pick4, { numbers: [1, 2, 3, 10] }, 'Each digit must be 0 to 9.'],
    ['wrong pool count', grove, { numbers: [1, 2, 3, 4] }, 'Pick exactly 5 numbers.'],
    ['pool out of range', grove, { numbers: [1, 2, 3, 4, 43] }, 'Numbers must be 1 to 42.'],
    ['duplicates', grove, { numbers: [1, 1, 2, 3, 4] }, 'Numbers must not repeat.'],
    ['missing Peach Ball', big, { numbers: [1, 2, 3, 4, 5] }, 'Peach Ball must be 1 to 20.'],
    ['Peach Ball out of range', big, { numbers: [1, 2, 3, 4, 5], bonus: 21 }, 'Peach Ball must be 1 to 20.'],
    ['bonus on a game without one', grove, { numbers: [1, 2, 3, 4, 5], bonus: 3 }, 'Grove 5 has no bonus ball.'],
    ['non-integer numbers', grove, { numbers: [1, 2, 3, 4, 'x'] }, 'Numbers must be a list of whole numbers.'],
  ])('rejects %s', (_name, game, picks, message) => {
    const result = validatePicks(game, picks);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(message);
  });
});

describe('evaluate', () => {
  it('Pick 3 straight wins only in exact order', () => {
    const draw = { numbers: [4, 0, 7] };
    expect(evaluate(pick3, { numbers: [4, 0, 7] }, draw)).toMatchObject({ tier: 'straight', prize: 500 });
    expect(evaluate(pick3, { numbers: [7, 0, 4] }, draw)).toMatchObject({ tier: null, prize: 0 });
  });

  it('Pick 4 straight pays $5,000', () => {
    expect(evaluate(pick4, { numbers: [1, 1, 2, 2] }, { numbers: [1, 1, 2, 2] }).prize).toBe(5000);
  });

  it.each([
    [[1, 2, 3, 4, 5], 'm5', 250_000],
    [[1, 2, 3, 4, 40], 'm4', 250],
    [[1, 2, 3, 39, 40], 'm3', 10],
    [[1, 2, 38, 39, 40], 'm2', 1],
    [[1, 37, 38, 39, 40], null, 0],
  ])('Grove 5 picks %j → %s', (numbers, tier, prize) => {
    const draw = { numbers: [1, 2, 3, 4, 5], jackpot: 250_000 };
    expect(evaluate(grove, { numbers }, draw)).toMatchObject({ tier, prize });
  });

  it.each([
    [[1, 2, 3, 4, 5], 7, 'm5b', 12_500_000],
    [[1, 2, 3, 4, 5], 8, 'm5', 250_000],
    [[1, 2, 3, 4, 50], 7, 'm4b', 5000],
    [[1, 2, 3, 4, 50], 8, 'm4', 100],
    [[1, 2, 3, 49, 50], 7, 'm3b', 50],
    [[1, 2, 3, 49, 50], 8, 'm3', 5],
    [[1, 2, 48, 49, 50], 7, 'm2b', 5],
    [[1, 47, 48, 49, 50], 7, 'm1b', 2],
    [[46, 47, 48, 49, 50], 7, 'm0b', 2],
    [[1, 2, 48, 49, 50], 8, null, 0],
  ])('Big Peach picks %j + %i → %s', (numbers, bonus, tier, prize) => {
    const draw = { numbers: [1, 2, 3, 4, 5], bonus: 7, jackpot: 12_500_000 };
    expect(evaluate(big, { numbers, bonus }, draw)).toMatchObject({ tier, prize });
  });

  it('reports JACKPOT when the draw has no amount', () => {
    expect(evaluate(grove, { numbers: [1, 2, 3, 4, 5] }, { numbers: [1, 2, 3, 4, 5] }).prize).toBe(JACKPOT);
  });
});

describe('quickPick', () => {
  it('always returns valid picks', () => {
    const rng = seededRng('quick-pick-test');
    for (const game of GAMES) {
      for (let i = 0; i < 200; i += 1) {
        expect(validatePicks(game, quickPick(game, rng))).toEqual({ valid: true, errors: [] });
      }
    }
  });
});
