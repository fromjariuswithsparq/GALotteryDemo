// Traceability: GAL-26 (deterministic seeded draw generator) · AD-3 · NFR-5.
// Same game + date + draw name always yields the same numbers. Future draws are never generated.

import { addDays, etDate, etToInstant, now as clockNow, weekday } from './clock.js';

/** Anchor for rolling-jackpot counting. */
const JACKPOT_ANCHOR = '2026-01-01';

/** cyrb53 string hash → 32-bit seed. */
export function hashSeed(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) ^ (h1 >>> 0);
}

/** mulberry32 PRNG: returns floats in [0, 1). */
export function seededRng(seedText) {
  let a = hashSeed(seedText) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawNumbers(game, date, drawName) {
  const rng = seededRng(`${game.slug}|${date}|${drawName ?? 'main'}`);
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  if (game.type === 'digits') {
    return { numbers: Array.from({ length: game.digits }, () => int(0, 9)), bonus: null };
  }
  const pool = Array.from({ length: game.max }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = int(0, i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const numbers = pool.slice(0, game.pick).sort((a, b) => a - b);
  return { numbers, bonus: game.bonus ? int(1, game.bonus.max) : null };
}

/** Draw slots for a game on an Eastern calendar date (may be empty). */
export function slotsOn(game, date) {
  if (!game.schedule.days.includes(weekday(date))) return [];
  return game.schedule.slots.map((s) => ({ ...s, instant: etToInstant(date, s.time) }));
}

/** Number of jackpot draws from the anchor up to and including `date`. */
function jackpotDrawIndex(game, date) {
  let count = 0;
  for (let d = JACKPOT_ANCHOR; d <= date; d = addDays(d, 1)) {
    if (game.schedule.days.includes(weekday(d))) count += 1;
  }
  return count - 1;
}

/** Rolling jackpot for the draw on `date`: grows each draw, resets after a seeded win. */
export function jackpotFor(game, date) {
  if (!game.jackpot) return null;
  const { start, increment, cycle } = game.jackpot;
  const k = Math.max(0, jackpotDrawIndex(game, date));
  const step = k % cycle;
  return { amount: start + increment * step, won: step === cycle - 1 };
}

function buildDraw(game, date, slot) {
  const { numbers, bonus } = drawNumbers(game, date, slot.drawName);
  const draw = {
    game: game.slug,
    gameName: game.name,
    date,
    drawName: slot.drawName,
    drawTime: slot.instant.toISOString(),
    numbers,
    bonus,
  };
  const jp = jackpotFor(game, date);
  if (jp) {
    draw.jackpot = jp.amount;
    draw.jackpotWon = jp.won;
  }
  return draw;
}

/** Completed draws for a game between two Eastern dates (inclusive), newest first. */
export function drawsBetween(game, from, to, at = clockNow()) {
  const out = [];
  for (let d = to; d >= from; d = addDays(d, -1)) {
    const slots = slotsOn(game, d).filter((s) => s.instant <= at).reverse();
    for (const slot of slots) out.push(buildDraw(game, d, slot));
  }
  return out;
}

/** The most recent `count` completed draws, newest first. */
export function latestDraws(game, count = 1, at = clockNow()) {
  const out = [];
  let d = etDate(at);
  for (let i = 0; out.length < count && i < 60; i += 1, d = addDays(d, -1)) {
    out.push(...drawsBetween(game, d, d, at));
  }
  return out.slice(0, count);
}

/** The next scheduled draw after `at`, with its jackpot. */
export function nextDraw(game, at = clockNow()) {
  let d = etDate(at);
  for (let i = 0; i < 8; i += 1, d = addDays(d, 1)) {
    const slot = slotsOn(game, d).find((s) => s.instant > at);
    if (slot) {
      const jp = jackpotFor(game, d);
      return {
        date: d,
        drawName: slot.drawName,
        drawTime: slot.instant.toISOString(),
        jackpot: jp ? jp.amount : null,
      };
    }
  }
  return null;
}
