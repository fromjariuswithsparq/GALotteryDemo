# Architectural Design Requirements: Peach Grove Lottery Player Web App (MVP)

| Field     | Value                                                     |
| --------- | --------------------------------------------------------- |
| Work item | [GAL-5](https://sparqholdings.atlassian.net/browse/GAL-5) |
| Status    | Draft, awaiting review                                    |
| Version   | 0.1 (2026-12-11)                                          |
| Inputs    | [BRD](01-brd.md), [Personas](02-personas.md), [PRD](03-prd.md) |

## 1. Context

The repo was modernized (commit `aeb3917`) from a 2019 webpack boilerplate to
Vite 8, React 19, React Router 8 and Express 5 on Node 24. This document sets
the architecture and test design for the MVP in the PRD, under these
constraints:

- The client QA team is standardizing on **Playwright**.
- No new dependencies without explicit approval (QI governance).
- Seeded, deterministic data. No real money, identity or draw feeds.
- Assert.IQ will be added after the MVP, so traceability must be built in now.

## 2. Architecture overview

```
 Browser (React SPA)                         Node 24 process
 ┌──────────────────────────┐   fetch /api  ┌──────────────────────────────┐
 │ Pages (react-router)     │ ────────────▶ │ Express 5                     │
 │ Components               │   JSON        │  /api/games    catalog         │
 │ Contexts: Auth, Cart,    │ ◀──────────── │  /api/draws    results         │
 │           AgeGate        │  httpOnly     │  /api/check    ticket check    │
 │ localStorage: cart,      │  session      │  /api/auth/*   mock accounts   │
 │   age confirmation       │  cookie       │  /api/orders   mock checkout   │
 └──────────────────────────┘               │ domain/ (pure logic)           │
                                            │  games, prizes, draws, quickPick│
                                            │ data/ seed + in-memory store   │
                                            │ dev: Vite middleware │ prod: dist/│
                                            └──────────────────────────────┘
```

One process serves both the API and the client (Vite middleware in dev,
`dist/` in production), as built in the scaffold.

## 3. Architecture decisions

| ID    | Decision | Alternatives considered | Rationale |
| ----- | -------- | ----------------------- | --------- |
| AD-1  | **React SPA + Express API in one Node process** | Next.js / SSR; separate API service | Already scaffolded. Simplest to run and demo. API is cleanly separated for tests. |
| AD-2  | **Mock data served by the API from a seeded generator** (not bundled in the client) | Client-only mock data; SQLite | Gives Playwright real API tests and Assert.IQ an API signal layer, with no database to run. |
| AD-3  | **Deterministic draws:** a seeded PRNG keyed by game + draw date generates numbers, so any date always yields the same result. A `DEMO_NOW` env var pins "now". | Static JSON fixtures | Unlimited history with no fixture upkeep; tests pin `DEMO_NOW` for repeatability (NFR-5). |
| AD-4  | **Shared pure domain module** (`server/domain/`) for game rules, prize tiers, odds, validation and Quick Pick. The client imports only the game definitions it needs for input rendering. | Logic duplicated in client and server | One source of truth for prize math. Easy to unit test. The server is authoritative for ticket checks. |
| AD-5  | **State: React context + hooks** (Auth, Cart, AgeGate). Cart and age confirmation persist in `localStorage`. | Redux Toolkit; Zustand | MVP state is small. Avoids new dependencies. |
| AD-6  | **Mock auth:** users and sessions in memory, passwords hashed with `node:crypto` `scrypt`, session id in an httpOnly, SameSite=Lax cookie parsed by a small helper. A demo user is seeded from `server/data/seed-users.js`. | Passport / JWT libs; cookie-parser | Realistic security posture (NFR-4) with zero new dependencies. Data resets on restart, which is acceptable for a demo. |
| AD-7  | **Orders in memory**, keyed to the user. Checkout validates every cart line on the server (game, picks, draws, price) and recomputes totals. | Trust client totals | Never trust client prices. This also gives meaningful negative API tests. |
| AD-8  | **Test framework: Playwright** for all UI, API, accessibility and responsive tests. **Vitest is kept for pure-logic unit tests only** (`server/domain/`). The scaffold's Vitest UI/API smoke tests move to Playwright. | Playwright only; Vitest + Testing Library for components | Matches the client's direction while keeping fast feedback on prize math. |
| AD-9  | **Accessibility checks via `@axe-core/playwright`** inside Playwright tests. | Manual audits only; Lighthouse | Automated, per-flow evidence for BR-11 / NFR-1. **Requires dependency approval.** |
| AD-10 | **Styling: plain CSS with custom properties** (existing `styles.css`), mobile-first. | Tailwind; CSS-in-JS | No new dependencies. Enough for the MVP. |

## 4. API contract (MVP)

All responses are JSON. Errors use `{ "error": string, "details"?: object }`
with a fitting 4xx status.

| Method | Path                  | Auth | Purpose / notes |
| ------ | --------------------- | ---- | --------------- |
| GET    | `/api/health`         | –    | Liveness (exists). |
| GET    | `/api/games`          | –    | All games: slug, name, price, matrix, schedule, prize tiers, odds, current jackpot, latest draw, next draw. |
| GET    | `/api/games/:slug`    | –    | One game plus its last 5 draws. 404 if unknown. |
| GET    | `/api/draws`          | –    | Query: `game`, `date` (YYYY-MM-DD) or `from`/`to`. Default last 7 days, newest first. |
| POST   | `/api/check`          | –    | Body `{ game, date, drawName?, numbers, bonus? }` → `{ draw, matches, tier, prize }`. 400 on invalid input; 404 when there's no such draw; 409 for a future draw. |
| POST   | `/api/auth/sign-up`   | –    | `{ name, email, password, dob }`. 400 for under 18 or a weak password; 409 for a duplicate email. Sets the session cookie. |
| POST   | `/api/auth/sign-in`   | –    | `{ email, password }`. 401 on bad credentials. Sets the session cookie. |
| POST   | `/api/auth/sign-out`  | ✓    | Clears the session. |
| GET    | `/api/auth/me`        | –    | Current user or 401. |
| POST   | `/api/orders`         | ✓    | `{ items: [{ game, plays: [{ numbers, bonus? }], draws }] }`. Server validates and prices → `{ orderNumber, total, items, createdAt }`. |
| GET    | `/api/orders`         | ✓    | The current user's orders, newest first. |

## 5. Code layout

```
server/
  app.js                 Express app, mounts routers
  index.js               Process entry (Vite dev middleware / dist in prod)
  routes/                games.js, draws.js, check.js, auth.js, orders.js
  domain/                games.js (definitions), prizes.js, draws.js (seeded PRNG),
                         validate.js, quickPick.js, clock.js (DEMO_NOW)
  data/                  store.js (in-memory users/sessions/orders), seed-users.js
  lib/                   cookies.js, passwords.js (scrypt)
src/
  api/                   fetch client
  context/               AuthContext, CartContext, AgeGateContext
  components/            Layout, NumberBalls, GameCard, PlayPanel, AgeGate, ...
  pages/                 Home, Results, Check, Games, GameDetail, Cart, Checkout,
                         Orders, SignIn, SignUp, NotFound
tests/
  e2e/                   Playwright UI specs, by story (s1-results.spec.js, ...)
  api/                   Playwright API specs (request fixture)
  a11y/                  axe scans per key page
  fixtures/              Shared fixtures (age gate pre-accepted, signed-in user)
server/domain/*.test.js  Vitest unit tests for pure logic
playwright.config.js
```

## 6. Test architecture

### 6.1 Layers

| Layer          | Tool                          | What it covers                                     | Signal layer |
| -------------- | ----------------------------- | -------------------------------------------------- | ------------ |
| Unit           | Vitest                        | Prize tiers, odds, validation, Quick Pick, seeded draws | Protection strength |
| API            | Playwright `request`          | Every endpoint in section 4, happy and negative paths | Protection strength |
| E2E UI         | Playwright                    | Stories S1–S6, persona journeys                   | Protection strength, outcome evidence |
| Accessibility  | Playwright + axe              | Key pages and the age-gate modal; keyboard-only flows (Walter) | Outcome evidence |
| Responsive     | Playwright projects           | Khiana flows at 375px, Betty flows at 1280px      | Protection strength |

### 6.2 Playwright configuration

- `webServer` starts the app with `DEMO_NOW=2026-12-11T17:00:00Z` on a test
  port, so dates and results are fixed.
- Projects: `desktop-chromium` (1280x800) and `mobile-chrome` (Pixel-class
  375px). WebKit and Firefox are phase 2.
- Retries: 0 locally, 2 in CI, **reported as flaky**, not counted as clean
  passes (feeds signal trustworthiness).
- Artifacts: trace on first retry, screenshot on failure, HTML + JUnit
  reporters (JUnit for Assert.IQ and CI ingestion).
- Locators: `getByRole` / `getByLabel` first (NFR-6). No CSS or XPath selectors
  in specs.
- Fixtures: `ageConfirmed` (seeds localStorage) and `signedInPage` (signs in the
  seeded demo user through the API), so tests don't repeat UI setup.

### 6.3 Traceability conventions

- Each spec file starts with a comment naming its GAL story and FR IDs:
  `// Traceability: GAL-<n> (S2 Ticket checker) · FR-7, FR-8, FR-9`
- Each test carries tags for the requirement and persona:
  `test('match 4 shows $250', { tag: ['@FR-9', '@khiana'] }, ...)`
- Story keys are added once the PRD stories exist in Jira. Until then, specs
  reference the PRD story ID (S1–S6).
- Healed tests (later, with Assert.IQ) record the failure signature and the fix
  rationale in the spec comment or commit message.

### 6.4 CI (planned)

There's no git remote yet. When one exists, a GitHub Actions workflow will run
`npm ci` → Vitest → `npx playwright install --with-deps chromium` → Playwright,
and publish the JUnit and HTML reports as artifacts. Signal emission follows the
QI signal-emission guidance once Assert.IQ is installed.

## 7. Requirements traceability (ADR → NFR)

| NFR   | Addressed by |
| ----- | ------------ |
| NFR-1 | AD-9, accessible components, keyboard specs |
| NFR-2 | Mobile-first CSS (AD-10), `mobile-chrome` project |
| NFR-3 | Vite production build, in-memory data |
| NFR-4 | AD-6, AD-7, server-side validation, `VITE_` prefix rule |
| NFR-5 | AD-3 (`DEMO_NOW`, seeded PRNG) |
| NFR-6 | Role-based markup, locator policy (6.2) |
| NFR-7 | Layout footer (exists), FR-21 spec |

## 8. Dependencies requiring approval

| Package                | Type | Why |
| ---------------------- | ---- | --- |
| `@playwright/test`     | dev  | Test framework (AD-8). Browsers installed via `npx playwright install chromium`. |
| `@axe-core/playwright` | dev  | Automated accessibility checks (AD-9). |

To be removed once their tests move to Playwright: `@testing-library/react`,
`@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom` (Vitest
stays, running in a Node environment).

## 9. Risks

| Risk | Mitigation |
| ---- | ---------- |
| Time-zone bugs in draw dates | All draw times defined in America/New_York; `clock.js` is the single source of "now"; unit tests cover the date boundaries. |
| In-memory data resets on restart | Acceptable for the demo. Playwright starts a fresh server per run, which helps isolation. |
| Flaky UI tests from async rendering | Web-first assertions (`expect(locator).toHave...`), no fixed waits, deterministic data. |

## Recommendation, next steps, owners, timeline

**Recommendation:** Approve AD-1 to AD-10 and the two dev dependencies in
section 8, then build in the PRD's slice order with the Playwright suite growing
alongside each slice.

| Next step | Owner | Timeline |
| --------- | ----- | -------- |
| Approve ADR and section 8 dependencies | Jarius Hayes | 2026-12-11 |
| Create GAL stories S1–S6 in Jira | Claude (draft) → Jarius (review) | After approval |
| Slice 1–5 build plus Playwright suite | Claude (draft) → Jarius (review) | After approval |
| Install Assert.IQ, run release confidence | Jarius Hayes | After MVP |
