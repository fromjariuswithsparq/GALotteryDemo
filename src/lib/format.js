// Display helpers shared by home and results (GAL-28, GAL-29). All times are Eastern.

const TZ = 'America/New_York';

export function formatDrawDate(isoDate) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDrawTime(isoInstant) {
  const d = new Date(isoInstant);
  const day = d.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time} ET`;
}

export function formatMoney(amount) {
  if (amount === null || amount === undefined) return '';
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `$${Number.isInteger(m) ? m : m.toFixed(1)} Million`;
  }
  return `$${amount.toLocaleString('en-US')}`;
}

export function etToday(isoInstant) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(isoInstant));
}

/** e.g. "Grove 5, December 10, 2026: 9, 13, 20, 28, 35" */
export function drawLabel(draw) {
  const name = draw.drawName ? `${draw.gameName} ${draw.drawName}` : draw.gameName;
  let label = `${name}, ${formatDrawDate(draw.date)}: ${draw.numbers.join(', ')}`;
  if (draw.bonus !== null && draw.bonus !== undefined) label += `, Peach Ball ${draw.bonus}`;
  return label;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function clock(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** e.g. "Daily at 12:29 PM (Midday) and 6:59 PM (Evening) ET" — GAL-32, GAL-33. */
export function scheduleText(schedule) {
  const days =
    schedule.days.length === 7 ? 'Daily' : schedule.days.map((d) => DAY_NAMES[d]).join(' and ');
  const times = schedule.slots
    .map((s) => (s.drawName ? `${clock(s.time)} (${s.drawName})` : clock(s.time)))
    .join(' and ');
  return `${days} at ${times} ET`;
}

export function prizeText(prize) {
  return prize === 'JACKPOT' ? 'Jackpot' : formatMoney(prize);
}
