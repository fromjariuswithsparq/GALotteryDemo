// Traceability: GAL-25 (game definitions, prize tiers and odds) · AD-4 · PRD §2.
// Pure module: no I/O, no clock. Shared by results, ticket check, play and pricing.

export const JACKPOT = 'JACKPOT';

const PICK_SLOTS = [
  { drawName: 'Midday', time: '12:29' },
  { drawName: 'Evening', time: '18:59' },
];

export const GAMES = [
  {
    slug: 'peach-pick-3',
    name: 'Peach Pick 3',
    type: 'digits',
    digits: 3,
    price: 1,
    schedule: { days: [0, 1, 2, 3, 4, 5, 6], slots: PICK_SLOTS },
    tiers: [{ id: 'straight', label: 'Straight (exact order)', match: 3, prize: 500 }],
  },
  {
    slug: 'peach-pick-4',
    name: 'Peach Pick 4',
    type: 'digits',
    digits: 4,
    price: 1,
    schedule: { days: [0, 1, 2, 3, 4, 5, 6], slots: PICK_SLOTS },
    tiers: [{ id: 'straight', label: 'Straight (exact order)', match: 4, prize: 5000 }],
  },
  {
    slug: 'grove-5',
    name: 'Grove 5',
    type: 'pool',
    pick: 5,
    max: 42,
    price: 1,
    schedule: { days: [0, 1, 2, 3, 4, 5, 6], slots: [{ drawName: null, time: '23:34' }] },
    jackpot: { start: 125_000, increment: 15_000, cycle: 24 },
    tiers: [
      { id: 'm5', label: 'Match 5', match: 5, prize: JACKPOT },
      { id: 'm4', label: 'Match 4', match: 4, prize: 250 },
      { id: 'm3', label: 'Match 3', match: 3, prize: 10 },
      { id: 'm2', label: 'Match 2', match: 2, prize: 1 },
    ],
  },
  {
    slug: 'big-peach-jackpot',
    name: 'Big Peach Jackpot',
    type: 'pool',
    pick: 5,
    max: 60,
    bonus: { name: 'Peach Ball', max: 20 },
    price: 2,
    schedule: { days: [2, 5], slots: [{ drawName: null, time: '23:00' }] },
    jackpot: { start: 10_000_000, increment: 2_500_000, cycle: 18 },
    tiers: [
      { id: 'm5b', label: '5 + Peach Ball', match: 5, bonus: true, prize: JACKPOT },
      { id: 'm5', label: '5', match: 5, bonus: false, prize: 250_000 },
      { id: 'm4b', label: '4 + Peach Ball', match: 4, bonus: true, prize: 5000 },
      { id: 'm4', label: '4', match: 4, bonus: false, prize: 100 },
      { id: 'm3b', label: '3 + Peach Ball', match: 3, bonus: true, prize: 50 },
      { id: 'm3', label: '3', match: 3, bonus: false, prize: 5 },
      { id: 'm2b', label: '2 + Peach Ball', match: 2, bonus: true, prize: 5 },
      { id: 'm1b', label: '1 + Peach Ball', match: 1, bonus: true, prize: 2 },
      { id: 'm0b', label: '0 + Peach Ball', match: 0, bonus: true, prize: 2 },
    ],
  },
];

export function getGame(slug) {
  return GAMES.find((g) => g.slug === slug) ?? null;
}

function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** Odds of each tier as "1 in N", derived from the game's matrix. */
export function tierOdds(game, tier) {
  if (game.type === 'digits') return 10 ** game.digits;
  const { pick, max } = game;
  const ways = choose(pick, tier.match) * choose(max - pick, pick - tier.match);
  let total = choose(max, pick);
  let favourable = ways;
  if (game.bonus) {
    total *= game.bonus.max;
    favourable *= tier.bonus ? 1 : game.bonus.max - 1;
  }
  return Math.round(total / favourable);
}

export function withOdds(game) {
  return { ...game, tiers: game.tiers.map((t) => ({ ...t, odds: tierOdds(game, t) })) };
}

/** Validates a player's picks. Returns { valid, errors }. */
export function validatePicks(game, picks) {
  const errors = [];
  const numbers = picks?.numbers;
  if (!Array.isArray(numbers) || !numbers.every(Number.isInteger)) {
    return { valid: false, errors: ['Numbers must be a list of whole numbers.'] };
  }
  if (game.type === 'digits') {
    if (numbers.length !== game.digits) errors.push(`Pick exactly ${game.digits} digits.`);
    if (numbers.some((n) => n < 0 || n > 9)) errors.push('Each digit must be 0 to 9.');
  } else {
    if (numbers.length !== game.pick) errors.push(`Pick exactly ${game.pick} numbers.`);
    if (numbers.some((n) => n < 1 || n > game.max)) errors.push(`Numbers must be 1 to ${game.max}.`);
    if (new Set(numbers).size !== numbers.length) errors.push('Numbers must not repeat.');
    if (game.bonus) {
      const b = picks.bonus;
      if (!Number.isInteger(b) || b < 1 || b > game.bonus.max) {
        errors.push(`${game.bonus.name} must be 1 to ${game.bonus.max}.`);
      }
    } else if (picks.bonus !== undefined && picks.bonus !== null) {
      errors.push(`${game.name} has no bonus ball.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

/** Compares picks with a draw. Returns { matched, bonusMatched, tier, prize }. */
export function evaluate(game, picks, draw) {
  if (game.type === 'digits') {
    const win = picks.numbers.every((n, i) => n === draw.numbers[i]);
    const tier = win ? game.tiers[0] : null;
    return {
      matched: win ? [...picks.numbers] : [],
      bonusMatched: false,
      tier: tier?.id ?? null,
      prize: tier ? tier.prize : 0,
    };
  }
  const drawn = new Set(draw.numbers);
  const matched = picks.numbers.filter((n) => drawn.has(n)).sort((a, b) => a - b);
  const bonusMatched = Boolean(game.bonus) && picks.bonus === draw.bonus;
  const tier = game.tiers.find(
    (t) => t.match === matched.length && (game.bonus ? t.bonus === bonusMatched : true),
  );
  let prize = tier ? tier.prize : 0;
  if (prize === JACKPOT) prize = draw.jackpot ?? JACKPOT;
  return { matched, bonusMatched, tier: tier?.id ?? null, prize };
}

/** Random valid picks. `rng` returns a float in [0, 1). */
export function quickPick(game, rng = Math.random) {
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  if (game.type === 'digits') {
    return { numbers: Array.from({ length: game.digits }, () => int(0, 9)) };
  }
  const pool = Array.from({ length: game.max }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = int(0, i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picks = { numbers: pool.slice(0, game.pick).sort((a, b) => a - b) };
  if (game.bonus) picks.bonus = int(1, game.bonus.max);
  return picks;
}
