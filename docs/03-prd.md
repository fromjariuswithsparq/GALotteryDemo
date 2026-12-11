# Product Requirements Document: Peach Grove Lottery Player Web App (MVP)

| Field     | Value                                                     |
| --------- | --------------------------------------------------------- |
| Work item | [GAL-3](https://sparqholdings.atlassian.net/browse/GAL-3) |
| Status    | Draft, awaiting review                                    |
| Version   | 0.1 (2026-12-11)                                          |
| Inputs    | [BRD](01-brd.md), [Personas](02-personas.md)              |
| Feeds     | [ADR](04-adr.md), GAL feature stories, Playwright suite   |

## 1. Product summary

A mobile-first player web app for the fictional **Peach Grove Lottery**. Players
can see results and jackpots, learn each game, check their numbers, and run a
simulated play-and-checkout flow. All data is seeded, and no real money is
involved.

## 2. Game lineup (fictional)

| Game              | Matrix                          | Price | Draws                          | Top prize                 |
| ----------------- | ------------------------------- | ----- | ------------------------------ | ------------------------- |
| Peach Pick 3      | 3 digits, 0–9 each (repeats allowed) | $1 | Daily, Midday 12:29 PM and Evening 6:59 PM ET | $500 (straight)   |
| Peach Pick 4      | 4 digits, 0–9 each (repeats allowed) | $1 | Daily, Midday 12:29 PM and Evening 6:59 PM ET | $5,000 (straight) |
| Grove 5           | 5 unique numbers from 1–42      | $1    | Daily, 11:34 PM ET             | Rolling jackpot, starts at $125,000 |
| Big Peach Jackpot | 5 unique from 1–60 + Peach Ball 1–20 | $2 | Tuesday and Friday, 11:00 PM ET | Rolling jackpot, starts at $10 million |

MVP play type for Pick 3/4 is **straight** (exact order) only. Box and combo
plays are phase 2.

### 2.1 Prizes and odds

**Peach Pick 3:** straight match $500, odds 1 in 1,000.
**Peach Pick 4:** straight match $5,000, odds 1 in 10,000.

**Grove 5**

| Match | Prize   | Odds (1 in) |
| ----- | ------- | ----------- |
| 5     | Jackpot | 850,668     |
| 4     | $250    | 4,598       |
| 3     | $10     | 128         |
| 2     | $1      | 11          |

**Big Peach Jackpot**

| Match            | Prize      | Odds (1 in)  |
| ---------------- | ---------- | ------------ |
| 5 + Peach Ball   | Jackpot    | 109,230,240  |
| 5                | $250,000   | 5,748,960    |
| 4 + Peach Ball   | $5,000     | 397,201      |
| 4                | $100       | 20,905       |
| 3 + Peach Ball   | $50        | 7,356        |
| 3                | $5         | 387          |
| 2 + Peach Ball   | $5         | 416          |
| 1 + Peach Ball   | $2         | 64           |
| 0 + Peach Ball   | $2         | 31           |

Odds are derived from each game's number matrix. Prize logic is a unit-tested
module (see ADR).

## 3. Information architecture

```
/                     Home: jackpot hero, card per game (latest result, next draw)
/results              Results: filter by game and date
/check                Ticket checker
/games                Game catalog
/games/:slug          Game detail: how to play, odds & prizes, recent results, play panel
/cart                 Cart
/checkout             Checkout (sign-in required) → confirmation
/account/orders       Order history (sign-in required)
/sign-in, /sign-up    Mock accounts
*                     Not found
```

The header has the brand, plus Games, Results, Check My Ticket, Cart (count),
and Sign in / account menu. The footer has play-responsibly messaging and the
not-affiliated, no-real-money disclaimer.

## 4. Functional requirements

IDs are stable. Each will become, or link to, a GAL story, and Playwright tests
tag the ID they cover.

### 4.1 Results and jackpots (BR-1, BR-2)

| ID    | Requirement |
| ----- | ----------- |
| FR-1  | The home page shows one card per game with the latest draw's numbers, draw date and draw name (e.g. Evening), current jackpot (rolling games), and next draw date/time. |
| FR-2  | The results page lists draws newest first, filterable by game and by date. The default is all games, last 7 days. |
| FR-3  | Winning numbers render as text (styled as balls), with an accessible label such as "Grove 5, December 10, 2026: 9, 13, 20, 28, 35". |
| FR-4  | An empty filter result shows a clear "no draws found" message, not a blank area. |

### 4.2 Game catalog (BR-4)

| ID    | Requirement |
| ----- | ----------- |
| FR-5  | The games page lists every game with name, price, draw schedule, and top prize or current jackpot. |
| FR-6  | The game detail page has sections for How to Play, Odds & Prizes (table from section 2.1), Recent Results (last 5 draws), and the Play panel (FR-11). |

### 4.3 Ticket checker (BR-3)

| ID    | Requirement |
| ----- | ----------- |
| FR-7  | The form takes a game, a draw (date, plus Midday/Evening for Pick games) and numbers. Inputs adapt to the game's matrix. No sign-in needed. |
| FR-8  | Validation: all numbers required, in range, unique for pool games; the Peach Ball is separate. Errors appear inline next to the field and are announced. |
| FR-9  | On submit, show the draw's winning numbers with matched numbers highlighted, and the prize tier and amount, or "Not a winner this time". The result is announced through a live region. |
| FR-10 | A date with no draw, or a future draw, shows a clear message (e.g. "No Grove 5 draw on that date" or "Results not available yet"). |

### 4.4 Simulated play and cart (BR-5)

| ID    | Requirement |
| ----- | ----------- |
| FR-11 | The play panel lets the player choose plays (1–5) and consecutive draws (1–7), then enter numbers per play or use Quick Pick per play (or for all). Clear resets a play. |
| FR-12 | A running total = price × plays × draws, updated live and shown before add to cart. |
| FR-13 | Add to Cart stores the ticket. The cart page lists tickets (game, picks, draws, subtotal), supports remove, and shows the grand total. The cart survives page reloads and signing in. |
| FR-14 | Checkout requires sign-in. Confirming creates a mock order with an order number and shows a confirmation that states no real money was charged. The cart then empties. |
| FR-15 | Order history (signed in) lists past orders newest first: order number, date, tickets, total. |
| FR-16 | *(Stretch / phase 2)* "Play again" on an order re-adds its tickets to the cart (Betty's replay). |

### 4.5 Age gate and accounts (BR-6, BR-7)

| ID    | Requirement |
| ----- | ----------- |
| FR-17 | On first visit, a modal asks "Are you 18 or older?". Yes is remembered on the device. No shows a blocked screen with play-responsibly resources. The modal traps focus while open and returns focus to the page afterwards. |
| FR-18 | Sign-up takes name, email, password (8+ characters) and date of birth. Users under 18 are rejected. Duplicate emails are rejected. |
| FR-19 | Sign in / sign out with email and password. The header reflects the auth state. A seeded demo account exists for walkthroughs and tests (credentials in the seed file, not in docs). |
| FR-20 | Visiting a sign-in-required page while signed out redirects to sign-in, then back to the original page. |

### 4.6 Global (BR-8)

| ID    | Requirement |
| ----- | ----------- |
| FR-21 | Every page shows the play-responsibly link and the not-affiliated, no-real-money disclaimer. |
| FR-22 | Unknown routes show a friendly not-found page with a link home. Unknown API routes return a JSON 404. |

## 5. User stories (candidate GAL stories)

Stories are ordered as the build slices (BRD recommendation). Each will be
created in Jira after this PRD is approved.

### S1: See latest results and jackpots (FR-1 to FR-4). Persona: Khiana

- **Given** I open the home page on my phone, **then** I see a card for each of
  the 4 games with the latest numbers and next draw, and the jackpot for
  rolling games.
- **Given** I am on Results, **when** I filter by Grove 5 and a date, **then**
  only that game's draws for that date are listed.
- **Given** a filter matches nothing, **then** I see "No draws found".

### S2: Check my ticket (FR-7 to FR-10). Personas: Khiana, Walter

- **Given** I pick Grove 5 and the latest draw date and enter 4 of the 5
  winning numbers, **when** I check, **then** I see "Match 4, $250" with the
  matched numbers highlighted.
- **Given** I enter a duplicate or out-of-range number, **then** I see an inline
  error and nothing is submitted.
- **Given** I use only the keyboard and a screen reader, **then** every input is
  labelled and the result is announced.

### S3: Learn a game (FR-5, FR-6). Personas: Walter, Betty

- **Given** I open Games, **then** I see all 4 games with price and schedule.
- **Given** I open Big Peach Jackpot, **then** I see how to play, the full odds
  & prizes table, and the last 5 results.

### S4: Build and cart a simulated ticket (FR-11 to FR-13). Persona: Betty

- **Given** I choose 2 plays and 3 draws on Peach Pick 3, **then** the total
  shows $6.00.
- **Given** I Quick Pick, **then** valid numbers fill every play.
- **Given** I add to cart and reload, **then** my ticket is still in the cart.

### S5: Age gate (FR-17). Personas: all

- **Given** a first visit, **then** the age gate blocks the page until I answer.
- **Given** I answer No, **then** I see the blocked screen with resources.
- **Given** I answered Yes before, **then** I am not asked again on this device.

### S6: Account, checkout and order history (FR-14, FR-15, FR-18 to FR-20). Persona: Betty

- **Given** I am signed out with items in my cart, **when** I check out,
  **then** I am sent to sign-in and returned to checkout with my cart intact.
- **Given** I confirm checkout, **then** I see an order number and a
  "no real money was charged" notice, and the order appears in my history.
- **Given** I sign up with a date of birth under 18, **then** I am rejected.

## 6. Non-functional requirements

| ID     | Requirement |
| ------ | ----------- |
| NFR-1  | **Accessibility:** WCAG 2.2 AA on all MVP pages. Zero serious/critical axe violations. Full keyboard operation. Visible focus. |
| NFR-2  | **Responsive:** all key flows work at 375px and 1280px widths, with no horizontal scrolling at 375px. |
| NFR-3  | **Performance:** home page interactive within 2.5s on a local production build. API responses under 200ms locally. |
| NFR-4  | **Security (mock-appropriate):** passwords hashed (never stored or logged in plain text), session in an httpOnly cookie, no secrets in the client bundle, server-side validation of all input. |
| NFR-5  | **Determinism:** seeded draw data and a configurable "now" so tests are repeatable. |
| NFR-6  | **Testability:** role- and label-based UI, so Playwright can use accessible locators. `data-testid` only where no accessible handle exists. |
| NFR-7  | **Compliance messaging:** disclaimer and play-responsibly link on every page (FR-21). |

## 7. Out of scope (MVP)

Real payments, deposits or prize claims; real draw data; scratchers, instant
games, Keno, combo packs; retailer locator; promotions and second chance;
native apps; real identity or geolocation checks. See the BRD for the phase 2
candidates raised by the personas.

## 8. Release slices

| Slice | Stories | Demo-able outcome                          |
| ----- | ------- | ------------------------------------------ |
| 1     | S5, S1  | Age gate, home and results with seeded data |
| 2     | S2      | Ticket checker                             |
| 3     | S3      | Catalog and game detail                    |
| 4     | S4      | Play panel and cart                        |
| 5     | S6      | Accounts, checkout, order history          |

## 9. Open questions

1. Is the 4-game lineup and prize structure right for the demo?
2. Is FR-16 (play again) a must-have for Betty's story, or stretch?
3. Should draw names follow the Midday/Evening pattern, or match the reference
   site's multiple daily draws?

## 10. Jira traceability

PRD stories are tracked as epics in the Jira project
[GAL](https://sparqholdings.atlassian.net/browse/GAL). Playwright and Vitest
specs reference the **story** key in their traceability header.

| Epic | PRD | Stories (requirements) |
| ---- | --- | ---------------------- |
| [GAL-7](https://sparqholdings.atlassian.net/browse/GAL-7) Project Foundation & Planning | – | GAL-3 PRD, GAL-4 BRD, GAL-5 ADR, GAL-6 Personas, GAL-16 Vite modernization (done), GAL-17 App shell (FR-21, FR-22), GAL-18 Git remote |
| [GAL-8](https://sparqholdings.atlassian.net/browse/GAL-8) Test Automation & Quality Platform | – | GAL-19 Playwright setup, GAL-20 Migrate smoke tests, GAL-21 axe scans (NFR-1), GAL-22 CI, GAL-23 Assert.IQ install, GAL-24 Traceability matrix |
| [GAL-9](https://sparqholdings.atlassian.net/browse/GAL-9) Lottery Domain & Mock Data API | – | GAL-25 Domain module, GAL-26 Seeded draws + DEMO_NOW (NFR-5), GAL-27 Games/draws API |
| [GAL-10](https://sparqholdings.atlassian.net/browse/GAL-10) Results & Jackpots | S1 | GAL-28 Home page (FR-1, FR-3), GAL-29 Results page (FR-2, FR-4) |
| [GAL-11](https://sparqholdings.atlassian.net/browse/GAL-11) Ticket Checker | S2 | GAL-30 Check API (FR-9, FR-10), GAL-31 Checker page (FR-7 to FR-10) |
| [GAL-12](https://sparqholdings.atlassian.net/browse/GAL-12) Game Catalog | S3 | GAL-32 Games list (FR-5), GAL-33 Game detail (FR-6) |
| [GAL-13](https://sparqholdings.atlassian.net/browse/GAL-13) Simulated Play & Cart | S4 | GAL-34 Play panel (FR-11, FR-12), GAL-35 Cart (FR-13) |
| [GAL-14](https://sparqholdings.atlassian.net/browse/GAL-14) Age Gate, Accounts & Checkout | S5, S6 | GAL-36 Age gate (FR-17), GAL-37 Auth API (FR-18, FR-19), GAL-38 Auth pages (FR-18 to FR-20), GAL-39 Checkout API (FR-14), GAL-40 Order history (FR-15) |
| [GAL-15](https://sparqholdings.atlassian.net/browse/GAL-15) Phase 2 Enhancements | – | GAL-41 Play again (FR-16), GAL-42 Favorite numbers, GAL-43 Box/combo plays, GAL-44 Scratchers, GAL-45 Retailer locator, GAL-46 Cross-browser, GAL-47 Persistence, GAL-48 Performance budgets (NFR-3) |

New work is logged in Jira before it starts. Work discovered along the way
goes to the backlog under the right epic.
