# Business Requirements Document: Peach Grove Lottery Player Web App (MVP)

| Field        | Value                                                     |
| ------------ | --------------------------------------------------------- |
| Work item    | [GAL-4](https://sparqholdings.atlassian.net/browse/GAL-4) |
| Status       | Draft, awaiting review                                    |
| Version      | 0.1 (2026-12-11)                                          |
| Owner        | Jarius Hayes                                              |
| Next docs    | [Personas](02-personas.md) → [PRD](03-prd.md) → [ADR](04-adr.md) |

> **Fictional scenario.** Peach Grove Lottery is an invented organization. This
> app is a demo for testing and training. It is not affiliated with or endorsed
> by any real lottery, and no real money changes hands.

## 1. Background

Peach Grove Lottery (PGL) is a fictional state lottery. Its player website, like
many in the industry, grew piece by piece: results, game information, ticket
checking and online play sit in separate flows, and the site is hard to use on a
phone. PGL wants a modern, mobile-first player web app.

At the same time, PGL's QA team is standardizing on **Playwright** as its test
framework. Leadership wants proof that the team can keep releasing quickly
without losing confidence in quality, so the new app will be built with
quality evidence from day one, using **Assert.IQ** as the accelerator.

## 2. Problem statement

1. Players can't quickly answer "did I win?" or "what's the jackpot?" on mobile.
2. Game rules and odds are hard to find, which puts off new players.
3. Release decisions rely on manual regression and gut feel, not evidence.
4. The QA team's move to Playwright needs a real reference project.

## 3. Business objectives

| ID    | Objective                                                                           |
| ----- | ----------------------------------------------------------------------------------- |
| BO-1  | Let players check results, jackpots and their own tickets in under 30 seconds on a phone. |
| BO-2  | Make every game's rules, prizes and odds easy to understand before play.            |
| BO-3  | Offer a simulated online play flow (pick numbers → cart → checkout) to prove the end-to-end experience. |
| BO-4  | Show that every release decision is backed by traceable, multi-signal quality evidence. |
| BO-5  | Give the QA team a Playwright reference implementation it can adopt.               |

## 4. Scope

### 4.1 In scope (MVP)

| Capability          | Summary                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| Results & jackpots  | Latest winning numbers per game, search by date and game, current jackpot, next draw time. |
| Game catalog        | List of draw games, plus a detail page per game with how to play and odds & prizes. |
| Ticket checker      | Enter numbers for a game and draw date to see whether, and how much, they won. |
| Simulated play      | Pick numbers or Quick Pick, choose plays and draws, cart, mock checkout. No real payment. |
| Age gate            | 18+ confirmation before the site can be used.                          |
| Mock accounts       | Mock sign-up and sign-in, needed for checkout and order history.       |

### 4.2 Out of scope (MVP)

- Real payments, wallets, deposits or prize claims.
- Real draw data. All results are seeded mock data.
- Scratchers, instant online games, Keno and combo packs (candidates for phase 2).
- Retailer locator (phase 2; relevant to persona Khiana).
- Native mobile apps, push notifications, promotions and second-chance contests.
- Real identity verification, geolocation or KYC.

## 5. Stakeholders

| Role                         | Interest                                              |
| ---------------------------- | ----------------------------------------------------- |
| PGL player experience lead   | Usable, mobile-first player journeys                  |
| PGL QA lead                  | Playwright adoption, evidence-based release decisions |
| PGL engineering lead         | Simple, maintainable architecture                     |
| Responsible gaming officer   | Age gate, play-responsibly messaging, no dark patterns |
| Sparq / Assert.IQ team       | Showing quality intelligence on a realistic app       |

## 6. Business requirements

| ID    | Requirement                                                                                   | Objective |
| ----- | --------------------------------------------------------------------------------------------- | --------- |
| BR-1  | Players can see the latest result, current jackpot and next draw for every game from the home page. | BO-1 |
| BR-2  | Players can look up past results by game and date.                                            | BO-1 |
| BR-3  | Players can check their own numbers against a draw and see the prize tier won.                | BO-1 |
| BR-4  | Each game has a page explaining how to play, the price, the draw schedule, prizes and odds.   | BO-2 |
| BR-5  | Players can build a simulated ticket (own picks or Quick Pick, plays, draws), see the total, and complete a mock checkout. | BO-3 |
| BR-6  | Users must confirm they are 18 or older before using the site.                                | BO-3 |
| BR-7  | Checkout and order history require a (mock) signed-in account.                                | BO-3 |
| BR-8  | Every page shows play-responsibly messaging and a not-affiliated, no-real-money disclaimer.   | BO-3 |
| BR-9  | Every MVP requirement is traced to a Jira story, and every story to Playwright tests (and back). | BO-4, BO-5 |
| BR-10 | Each pull request gets an Assert.IQ release-confidence read across the four signal layers.    | BO-4 |
| BR-11 | Key flows meet WCAG 2.2 AA and are checked automatically.                                     | BO-1, BO-4 |
| BR-12 | Key flows work, and are tested, at phone and desktop viewports.                               | BO-1, BO-4 |

## 7. Success measures

| Measure                 | Target for the MVP demo                                                  | Signal layer |
| ----------------------- | ------------------------------------------------------------------------ | ------------ |
| Traceability            | 100% of MVP stories link to at least one Playwright test, and every test links back to its story | Protection strength |
| Release confidence      | Assert.IQ release-confidence summary produced for the MVP PR             | Decision confidence |
| Accessibility           | Zero serious/critical axe violations on key flows                        | Outcome evidence |
| Mobile readiness        | Key flows pass at 375px and 1280px widths                                | Protection strength |
| Test trustworthiness    | No known-flaky tests in the suite at demo time                           | Signal trustworthiness |
| Task time (BO-1)        | Ticket check completed in under 30 seconds (scripted walkthrough)        | Outcome evidence |

A single number is never used as the release decision: these measures are read
together.

## 8. Assumptions and constraints

- **A-1** Game names, rules and prizes are fictional but modeled on common US
  draw games (pick-3, pick-4, 5-of-42 daily, multi-state style jackpot).
- **A-2** Draw data is seeded and deterministic, so tests are repeatable.
- **A-3** Accounts are mock: credentials live in memory/seed data, not a real
  identity provider.
- **C-1** The test framework is Playwright, with Vitest allowed only for pure
  logic units (see [ADR](04-adr.md)).
- **C-2** No new dependencies without explicit approval (QI governance).
- **C-3** The branding must not imitate any real lottery's name, logo or design.

## 9. Risks

| Risk                                                   | Mitigation                                           |
| ------------------------------------------------------ | ---------------------------------------------------- |
| Demo deadline (target 2026-12-11, 12:30 PM ET) is very tight | Ship the MVP in thin slices. Results and ticket checker first, then catalog, then simulated play. |
| Mock app read as a real lottery                        | Fictional brand plus disclaimer on every page (BR-8). |
| Flaky end-to-end tests weaken the release signal       | Seeded data, stable test IDs, role-based locators, Playwright retries reported as flakes, not passes. |
| Scope creep (scratchers, retailer locator)             | Logged as phase 2 in the PRD backlog.                |

## 10. Reference research (summary)

A review of a real state lottery site (galottery.com, 2026-12-11) informed the
functional baseline, paraphrased here:

- Primary navigation: games, buy now, winners, player zone, winning numbers,
  plus sign in / register.
- The winning-numbers page offers search by date, by number and by game, a
  ticket-check box, and a card per game with the latest result, jackpot and next
  draw.
- Game detail pages pair the jackpot and draw time with tabs for buy, how to
  play, odds & prizes and past results.
- The buy flow is three steps: number of plays, number of draws, then own picks
  or Quick Pick, with a running total and add-to-cart.

Only the functional patterns are reused. Brand, copy, imagery and game names are
original.

## Recommendation, next steps, owners, timeline

**Recommendation:** Approve this BRD as the baseline. Build the MVP in the order
results → ticket checker → catalog → simulated play → accounts, so a partial
build is still demo-able.

| Next step                                  | Owner         | Timeline        |
| ------------------------------------------ | ------------- | --------------- |
| Review and approve BRD                     | Jarius Hayes  | 2026-12-11      |
| Approve personas, PRD, ADR                 | Jarius Hayes  | 2026-12-11      |
| Create GAL stories from PRD requirements   | Claude (draft) → Jarius (review) | After PRD approval |
| Build MVP and Playwright suite             | Claude (draft) → Jarius (review) | After ADR approval |
| Drop in Assert.IQ, run release confidence  | Jarius Hayes  | After MVP       |
