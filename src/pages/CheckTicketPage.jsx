// Traceability: GAL-31 (ticket checker page) · FR-7, FR-8, FR-9, FR-10 · BR-3 · NFR-1 · personas Khiana, Walter.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { formatDrawDate, formatMoney } from '../lib/format.js';

const GAME_RULES = {
  'peach-pick-3': { name: 'Peach Pick 3', type: 'digits', count: 3, min: 0, max: 9 },
  'peach-pick-4': { name: 'Peach Pick 4', type: 'digits', count: 4, min: 0, max: 9 },
  'grove-5': { name: 'Grove 5', type: 'pool', count: 5, min: 1, max: 42 },
  'big-peach-jackpot': { name: 'Big Peach Jackpot', type: 'pool', count: 5, min: 1, max: 60, bonusMax: 20 },
};

function emptyPicks(rules) {
  return { numbers: Array(rules.count).fill(''), bonus: '' };
}

function validate(rules, form) {
  const errors = {};
  if (!form.date) errors.date = 'Enter the draw date from your ticket.';
  if (rules.type === 'digits' && !form.drawName) errors.drawName = 'Choose Midday or Evening.';
  const nums = form.picks.numbers;
  nums.forEach((v, i) => {
    const n = Number(v);
    if (v === '') errors[`n${i}`] = 'Required.';
    else if (!Number.isInteger(n) || n < rules.min || n > rules.max) errors[`n${i}`] = `Use ${rules.min} to ${rules.max}.`;
  });
  if (rules.type === 'pool') {
    const seen = new Map();
    nums.forEach((v, i) => {
      if (v === '' || errors[`n${i}`]) return;
      if (seen.has(Number(v))) errors[`n${i}`] = 'Already used. Numbers must not repeat.';
      seen.set(Number(v), i);
    });
  }
  if (rules.bonusMax) {
    const b = Number(form.picks.bonus);
    if (form.picks.bonus === '') errors.bonus = 'Required.';
    else if (!Number.isInteger(b) || b < 1 || b > rules.bonusMax) errors.bonus = `Use 1 to ${rules.bonusMax}.`;
  }
  return errors;
}

function prizeMessage(result) {
  if (!result.tier) return 'Not a winner this time.';
  const amount = typeof result.prize === 'number' ? formatMoney(result.prize) : 'the jackpot';
  return result.tier === 'm5' || result.tier === 'm5b'
    ? `Jackpot! You matched ${result.tierLabel} and won ${amount}.`
    : `You won ${amount}! (${result.tierLabel})`;
}

export default function CheckTicketPage() {
  const [params] = useSearchParams();
  const initialGame = GAME_RULES[params.get('game')] ? params.get('game') : 'grove-5';
  const [game, setGame] = useState(initialGame);
  const rules = GAME_RULES[game];
  const [latest, setLatest] = useState({});
  const [form, setForm] = useState({ date: '', drawName: '', picks: emptyPicks(rules) });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [outcome, setOutcome] = useState(null); // { result } | { error }
  const [maxDate, setMaxDate] = useState(undefined);
  const firstInput = useRef(null);

  useEffect(() => {
    fetch('/api/games')
      .then((r) => r.json())
      .then((data) => {
        setMaxDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(data.asOf)));
        setLatest(Object.fromEntries(data.games.map((g) => [g.slug, g.latestDraw])));
      })
      .catch(() => {});
  }, []);

  // Default the draw to the game's latest draw.
  useEffect(() => {
    const d = latest[game];
    setForm({ date: d?.date ?? '', drawName: d?.drawName ?? '', picks: emptyPicks(GAME_RULES[game]) });
    setErrors({});
    setSubmitted(false);
    setOutcome(null);
  }, [game, latest]);

  function setNumber(i, value) {
    setForm((f) => {
      const numbers = [...f.picks.numbers];
      numbers[i] = value.replace(/[^0-9]/g, '').slice(0, 2);
      return { ...f, picks: { ...f.picks, numbers } };
    });
  }

  useEffect(() => {
    if (submitted) setErrors(validate(rules, form));
  }, [form, rules, submitted]);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    const found = validate(rules, form);
    setErrors(found);
    setOutcome(null);
    if (Object.keys(found).length) return;
    const body = {
      game,
      date: form.date,
      drawName: rules.type === 'digits' ? form.drawName : undefined,
      numbers: form.picks.numbers.map(Number),
      bonus: rules.bonusMax ? Number(form.picks.bonus) : undefined,
    };
    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setOutcome(res.ok ? { result: data } : { error: data.error ?? 'Something went wrong.' });
    } catch {
      setOutcome({ error: "We couldn't check your ticket. Please try again." });
    }
  }

  function reset() {
    const d = latest[game];
    setForm({ date: d?.date ?? '', drawName: d?.drawName ?? '', picks: emptyPicks(rules) });
    setErrors({});
    setSubmitted(false);
    setOutcome(null);
    firstInput.current?.focus();
  }

  const errorCount = Object.keys(errors).length;
  const result = outcome?.result;
  const matched = new Set(result?.matches ?? []);

  return (
    <>
      <h1>Check my ticket</h1>
      <p>Enter the numbers from your ticket to see if you won. No sign-in needed.</p>

      <form className="checker" onSubmit={onSubmit} noValidate aria-label="Ticket details">
        <div className="field">
          <label htmlFor="check-game">Game</label>
          <select id="check-game" value={game} onChange={(e) => setGame(e.target.value)}>
            {Object.entries(GAME_RULES).map(([slug, r]) => (
              <option key={slug} value={slug}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="check-date">Draw date</label>
          <input
            id="check-date"
            type="date"
            value={form.date}
            max={maxDate}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'err-date' : undefined}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
          {errors.date && <p id="err-date" className="field-error">{errors.date}</p>}
        </div>

        {rules.type === 'digits' && (
          <fieldset className="field" aria-describedby={errors.drawName ? 'err-drawName' : undefined}>
            <legend>Draw</legend>
            <div className="radio-row">
              {['Midday', 'Evening'].map((name) => (
                <label key={name}>
                  <input
                    type="radio"
                    name="drawName"
                    value={name}
                    checked={form.drawName === name}
                    onChange={() => setForm((f) => ({ ...f, drawName: name }))}
                  />{' '}
                  {name}
                </label>
              ))}
            </div>
            {errors.drawName && <p id="err-drawName" className="field-error">{errors.drawName}</p>}
          </fieldset>
        )}

        <fieldset className="field">
          <legend>
            Your numbers{' '}
            <span className="hint">
              ({rules.type === 'digits'
                ? `${rules.count} digits, 0 to 9, in order`
                : `${rules.count} different numbers, ${rules.min} to ${rules.max}`})
            </span>
          </legend>
          <div className="number-row">
            {form.picks.numbers.map((v, i) => (
              <div className="number-cell" key={`${game}-${i}`}>
                <label htmlFor={`n${i}`} className="sr-only">
                  {rules.type === 'digits' ? `Digit ${i + 1}` : `Number ${i + 1}`}
                </label>
                <input
                  id={`n${i}`}
                  ref={i === 0 ? firstInput : undefined}
                  className="number-input"
                  inputMode="numeric"
                  autoComplete="off"
                  value={v}
                  aria-invalid={Boolean(errors[`n${i}`])}
                  aria-describedby={errors[`n${i}`] ? `err-n${i}` : undefined}
                  onChange={(e) => setNumber(i, e.target.value)}
                />
                {errors[`n${i}`] && <p id={`err-n${i}`} className="field-error">{errors[`n${i}`]}</p>}
              </div>
            ))}
            {rules.bonusMax && (
              <div className="number-cell">
                <label htmlFor="bonus" className="bonus-label">
                  Peach Ball
                </label>
                <input
                  id="bonus"
                  className="number-input number-input-bonus"
                  inputMode="numeric"
                  autoComplete="off"
                  value={form.picks.bonus}
                  aria-invalid={Boolean(errors.bonus)}
                  aria-describedby={errors.bonus ? 'err-bonus' : undefined}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, picks: { ...f.picks, bonus: e.target.value.replace(/[^0-9]/g, '').slice(0, 2) } }))
                  }
                />
                {errors.bonus && <p id="err-bonus" className="field-error">{errors.bonus}</p>}
              </div>
            )}
          </div>
        </fieldset>

        <div className="checker-actions">
          <button type="submit" className="btn btn-primary">
            Check ticket
          </button>
          {(outcome || submitted) && (
            <button type="button" className="btn" onClick={reset}>
              Check another ticket
            </button>
          )}
        </div>
      </form>

      <div className="sr-only" role="alert">
        {submitted && errorCount > 0
          ? `${errorCount} ${errorCount === 1 ? 'problem' : 'problems'} with your ticket. Please fix the highlighted fields.`
          : ''}
      </div>

      <section className="check-result" aria-live="polite" aria-labelledby={outcome ? 'result-heading' : undefined}>
        {outcome?.error && (
          <p className="status status-error" id="result-heading">
            {outcome.error}
          </p>
        )}
        {result && (
          <div className={`result-card ${result.tier ? 'is-winner' : ''}`} data-testid="check-result">
            <h2 id="result-heading">{prizeMessage(result)}</h2>
            <p className="draw-meta">
              {result.draw.gameName}
              {result.draw.drawName ? ` ${result.draw.drawName}` : ''}, {formatDrawDate(result.draw.date)}. Winning
              numbers:
            </p>
            <ul className="ball-row result-balls" aria-label="Winning numbers">
              {result.draw.numbers.map((n, i) => {
                const hit = rules.type === 'digits' ? Boolean(result.tier) : matched.has(n);
                return (
                  <li key={i} className={`ball ${hit ? 'ball-match' : ''}`}>
                    {n}
                    {hit && <span className="sr-only"> (matched)</span>}
                    {hit && <span className="match-mark" aria-hidden="true">✓</span>}
                  </li>
                );
              })}
              {result.draw.bonus !== null && (
                <li className={`ball ball-bonus ${result.bonusMatched ? 'ball-match' : ''}`}>
                  {result.draw.bonus}
                  <span className="sr-only"> Peach Ball{result.bonusMatched ? ' (matched)' : ''}</span>
                  {result.bonusMatched && <span className="match-mark" aria-hidden="true">✓</span>}
                </li>
              )}
            </ul>
            <p>
              {rules.type === 'digits'
                ? result.tier
                  ? 'All digits matched in order.'
                  : 'Digits must match in exact order to win.'
                : `You matched ${result.matches.length} of 5${rules.bonusMax ? `${result.bonusMatched ? ' plus the Peach Ball' : ', no Peach Ball'}` : ''}.`}
            </p>
          </div>
        )}
      </section>
    </>
  );
}
