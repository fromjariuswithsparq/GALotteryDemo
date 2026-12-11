# User Personas: Peach Grove Lottery Player Web App

| Field     | Value                                                     |
| --------- | --------------------------------------------------------- |
| Work item | [GAL-6](https://sparqholdings.atlassian.net/browse/GAL-6) |
| Status    | Draft, awaiting review                                    |
| Version   | 0.1 (2026-12-11)                                          |
| Inputs    | [BRD](01-brd.md) objectives BO-1 to BO-5                  |
| Feeds     | [PRD](03-prd.md) user stories and Playwright test projects |

> Personas are fictional composites for design and testing. Any resemblance to
> real people is coincidental.

## Summary

| Persona | Archetype                 | Primary device       | Top job                              | Drives requirements |
| ------- | ------------------------- | -------------------- | ------------------------------------ | ------------------- |
| Khiana  | Jackpot chaser, retail buyer | Phone (Android, Chrome) | "Did my gas-station ticket win?"     | Results, jackpots, ticket checker, mobile |
| Betty   | Daily numbers regular     | Laptop + phone       | "Replay my usual numbers, fast."     | Simulated play, accounts, order history, catalog |
| Walter  | Accessibility-reliant player | Desktop, screen reader + 200% zoom | "Find results and rules without a mouse." | WCAG 2.2 AA, keyboard flows, clear content |

---

## 1. Khiana: the jackpot chaser

**Snapshot:** 31, works shifts, pronouns she/her. Plays only when a big jackpot
makes the news. Buys tickets in person at the gas station because it feels
easier and more "real" than buying online.

**Quote:** "I'm not making an account just to see if I won. Show me the numbers."

**Goals**
- See the current jackpot and next draw at a glance.
- Check a paper ticket's numbers against the latest draw in seconds.
- Understand what a partial match pays.

**Frustrations**
- Sites that push sign-up or buying before showing results.
- Tiny number balls and tables that don't fit a phone screen.
- Not knowing whether "Match 3" is worth going back to the store for.

**Behaviors and context**
- Checks results on her phone, often one-handed, often on mobile data.
- Rarely visits more than two pages per session.
- Does not trust online play yet. A smooth demo of it may change that later.

**Key journeys (MVP)**
1. Home → see jackpot and latest numbers for the big-jackpot game.
2. Ticket checker → choose game and draw date → enter numbers → see prize tier.
3. Game page → odds & prizes, to see what a partial match pays.

**Quality focus:** mobile viewport (375px), speed, no sign-in required for
results or ticket check. Phase 2 interest: retailer locator.

---

## 2. Betty: the daily numbers regular

**Snapshot:** 58, office manager. Plays the pick-3 and pick-4 games almost
every day with the same "family numbers", and enjoys scratch-offs. Likes the
idea of replaying those numbers online without re-entering them.

**Quote:** "Same numbers, every evening draw. Don't make me type them again."

**Goals**
- Replay usual numbers for midday and evening draws with minimal steps.
- See recent draw history for favorite games.
- Keep a record of what was played (order history).

**Frustrations**
- Re-entering the same picks every time.
- Unclear totals when choosing several plays across several draws.
- Losing a cart after signing in.

**Behaviors and context**
- Uses a laptop at lunch and a phone in the evening.
- Comfortable with accounts, and expects to stay signed in.
- Wants scratch-offs online too (out of MVP scope; phase 2 candidate).

**Key journeys (MVP)**
1. Sign in (mock) → game page → enter own numbers → choose plays and draws →
   check the total → add to cart → mock checkout.
2. Order history → replay a previous order (phase 2 if time is short; see PRD).
3. Results → filter by game and date to review the past week.

**Quality focus:** cart and total accuracy, auth state across pages, input
validation for number picks, desktop and mobile viewports.

---

## 3. Walter: the accessibility-reliant player

**Snapshot:** 70, retired teacher with low vision. Uses a screen reader (NVDA)
and browser zoom at 200%, mostly keyboard only. Plays the 5-of-42 daily game
weekly.

**Quote:** "If the screen reader just says 'button, button, button', I give up."

**Goals**
- Hear results announced in a sensible order (game, date, numbers).
- Complete the ticket check and age gate with the keyboard alone.
- Read rules and odds in plain language.

**Frustrations**
- Number balls rendered as images with no text alternative.
- Focus disappearing into modals (like age gates) or getting trapped there.
- Low-contrast text and layouts that break at 200% zoom.

**Behaviors and context**
- Navigates by headings and landmarks.
- Will abandon a flow at the first inaccessible control.

**Key journeys (MVP)**
1. Age gate → confirm with keyboard → focus returns to the page content.
2. Results → navigate by heading → numbers read as text.
3. Ticket checker → labelled inputs → result announced (live region).

**Quality focus:** WCAG 2.2 AA, axe checks in Playwright, keyboard-only
Playwright flows, visible focus, role-based locators (which also make tests
sturdier).

---

## Persona-to-test mapping (for the ADR)

| Persona | Playwright project / tag            | Viewport          |
| ------- | ----------------------------------- | ----------------- |
| Khiana  | `mobile-chrome`, tag `@khiana`       | 375 x 812 (Pixel-class) |
| Betty   | `desktop-chromium`, tag `@betty`     | 1280 x 800        |
| Walter  | `desktop-chromium` + axe, tag `@walter @a11y` | 1280 x 800, plus a zoom check |

## Open questions

- Is "Walter" the right name and profile for the third persona?
- Should Betty's scratch-off interest pull a scratcher feature into phase 2?
- Should Khiana's gas-station habit pull the retailer locator into phase 2?
