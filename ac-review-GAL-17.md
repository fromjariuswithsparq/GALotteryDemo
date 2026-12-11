# AC Review: GAL-17 — Peach Grove app shell: branding, navigation and global footer

**Verdict:** NEEDS-PRODUCT-INPUT
**Input quality:** Normal. The ACs were fetched from Jira ([GAL-17](https://sparqholdings.atlassian.net/browse/GAL-17), status QA Ready, GAL Sprint 1).

**Meta-finding (format):** The 6 ACs are flat bullets, but this project's convention is Given/When/Then (`ac_review.preferred_format: gwt`). The rewrites below use GWT.

**Requirements cited:** FR-21, FR-22, NFR-1, NFR-2, NFR-7, plus PRD §3 (information architecture). BR-8 and C-3 from the BRD also apply.

**Gating policy:** strict. Any Critical finding blocks test generation until it is resolved or you explicitly confirm the rewrite.

## Summary

| Severity | Count |
|---|---:|
| ACs reviewed | 6 |
| Critical | 1 |
| Major | 4 |
| Minor | 1 |
| READY as written | 0 |

**Cross-story issues: 2**
- GAL-36's age-gate "blocked" screen has no disclaimer.
- FR-22's API half has no AC in this story.

**Overall:** The ACs describe the right behaviour, and the build mostly matches it. The problems are about oracles: words like "usable", "friendly", "every page" and "original" can't be checked yes/no as written. One real implementation gap also surfaced during the review (finding X-1).

## Per-AC Findings

| # | AC (abbreviated) | Status | Severity | Issue |
|---|---|---|---|---|
| 1 | Header shows brand + Games, Results, Check My Ticket, Cart (count), Sign in / account menu | NEEDS-REWRITE | Major | **Missing data conditions:** "Sign in / account menu" has two states, but the account menu belongs to GAL-38, which is not yet built. "Cart (with item count)" doesn't say which count or how it's announced; the cart is built in GAL-35 and the count is always 0 today. Link destinations aren't stated. **Compound:** 7 elements in one AC. |
| 2 | Navigation collapses to a usable menu at 375px, no horizontal scrolling | NEEDS-REWRITE | **Critical** | **Ambiguous wording:** "usable" has no oracle. The no-horizontal-scroll half is measurable. Missing: keyboard operation of the toggle, the expanded/collapsed state, the menu closing after navigation, and the 1280px behaviour that NFR-2 requires. |
| 3 | Footer on every page shows play-responsibly link + disclaimer | NEEDS-REWRITE | Major | **Missing data conditions:** "every page" is undefined. Does it include the not-found page, the Cart and Sign-in placeholders, and the age-gate blocked screen? (See X-1.) The disclaimer has no required wording, so there's no oracle for its content. |
| 4 | Unknown routes show a friendly not-found page with a link home | NEEDS-REWRITE | Major | **Ambiguous:** "friendly" has no oracle; the heading text and link destination are the real check. **Incomplete:** FR-22 also requires that unknown **API** routes return a JSON 404. The story claims FR-22, but no AC covers that half. |
| 5 | Landmarks + skip-to-content link present | NEEDS-REWRITE | Minor | "Present" doesn't check behaviour. The skip link should be the first focusable element, visible on focus, and move focus to `main`. |
| 6 | Branding is original, doesn't imitate any real lottery | NEEDS-REWRITE | Major | **Missing oracle:** this is subjective and can't be automated. It needs an explicit manual checklist and a named reviewer, then routing to a manual test (BRD C-3). |

## Cross-AC / Cross-Story Issues

**X-1 · "Every page" vs. the age-gate blocked screen (Major). RESOLVED 2026-12-11:** the PO ruled this a defect. It's logged as [GAL-57](https://sparqholdings.atlassian.net/browse/GAL-57) (blocks GAL-17, relates to GAL-36), and AC-3 in Jira now includes the blocked screen. Reproduced on the dev build: no footer, no disclaimer text, and "Play responsibly" is a heading, not a link.
- **Requirement:** BR-8 and FR-21 say *every* page shows the play-responsibly link **and** the not-affiliated, no-real-money disclaimer.
- **What the code does:** when a visitor answers "No", `src/components/AgeGate.jsx` (GAL-36) replaces the whole app with a blocked screen. That screen has the helpline but no header, no footer and **no not-affiliated / no-real-money disclaimer**.
- **Decision needed:** either the blocked screen is exempt, or it's a defect against FR-21. Decide which before AC 3 is tested, or a test of AC 3 will either miss this screen or fail on it.

**X-2 · FR-22 is split across layers (Major)**
- The API half of FR-22 (a JSON 404 for unknown `/api/*` routes) is implemented in `server/app.js` and unit-tested in `server/app.test.js`.
- But it isn't in any GAL-17 AC, and it isn't in a Playwright `request` spec.
- **Decision needed:** either add an AC here, or move the API half to [GAL-27](https://sparqholdings.atlassian.net/browse/GAL-27) and update the traceability.

**Domain gap checks (config `ac_review.domain_gap_checks`)**
- **a11y:** no UI AC names a keyboard or screen-reader outcome except AC 5. NFR-1 is cited but not stated as an AC. Rewrites below add these.
- **age-gate:** the shell is rendered but inert behind the 18+ dialog. That behaviour belongs to GAL-36, apart from X-1.
- **geo-comply:** not applicable. The Cart link only navigates; nothing is added to a cart or bought.

## Proposed Rewrites (GWT)

**AC 1a: header brand and primary navigation**
> Given a visitor has confirmed they are 18+ and is on any page at 1280px width,
> When the page loads,
> Then the header shows a "Peach Grove Lottery home" link to `/`, and a navigation landmark named "Main" with links Games → `/games`, Results → `/results`, Check My Ticket → `/check`, Cart → `/cart`, and Sign in → `/sign-in`,
> And the link for the current page is marked as current (`aria-current="page"`).

**AC 1b: cart count**
> Given a visitor with no tickets in their cart,
> When they view the header,
> Then the Cart link shows the count "0" and its accessible name is "Cart, 0 items".
> *(The count increasing as tickets are added belongs in GAL-35; the signed-in account menu belongs in GAL-38. Remove "/ account menu" from this story.)*

**AC 2a: mobile menu (resolves the Critical finding)**
> Given a visitor on any page at 375px width,
> When the page loads,
> Then the navigation links are hidden behind a "Menu" button with `aria-expanded="false"`, and the page has no horizontal scrolling.

**AC 2b: mobile menu interaction**
> Given the collapsed menu at 375px,
> When the visitor activates "Menu" by mouse, Enter or Space,
> Then `aria-expanded` becomes "true", all five navigation links are visible and reachable by Tab in order, and there is still no horizontal scrolling,
> And when they choose a link, they land on that page and the menu is collapsed again.

**AC 2c: desktop layout**
> Given a visitor at 1280px width,
> When any page loads,
> Then all navigation links are visible inline and no "Menu" button is shown.

**AC 3: footer on every page**
> Given a visitor on any routed page — Home, Results, Games, Game detail, Check My Ticket, Cart, Sign in, Play responsibly, and the not-found page —
> When the page loads,
> Then the footer (`contentinfo` landmark) contains a "Play responsibly" link to `/play-responsibly`, and the text "Not affiliated with, or endorsed by, any state lottery" and "No real money".
> *(Add "and the age-gate blocked screen" here or state the exemption, per X-1.)*

**AC 4a: not-found page**
> Given a visitor navigates to a path that matches no route (e.g. `/does-not-exist`),
> When the page loads,
> Then they see a level-1 heading "Page not found" and a "Back to home" link that takes them to `/`, with the header and footer still shown.

**AC 4b: unknown API route (or move to GAL-27, per X-2)**
> Given a client calls an unknown API path such as `GET /api/nope`,
> When the server responds,
> Then the status is 404 and the body is the JSON error envelope, not HTML.

**AC 5: landmarks and skip link**
> Given a keyboard user on any page,
> When they press Tab once from page load,
> Then the first focused element is a visible "Skip to content" link,
> And pressing Enter moves focus to the `main` landmark,
> And the page has exactly one each of `banner`, `navigation` "Main", `main` and `contentinfo`.

**AC 6: original branding (manual)**
> Given the app shell on desktop and mobile,
> When a reviewer compares it to the Georgia Lottery's site and other real lotteries' sites,
> Then the brand name, logo or mark, colour palette and game names do not reproduce any real lottery's,
> And the reviewer records pass or fail with their name and date.
> *(Route to `generate-manual-test-case`, `routed-to-manual-because: subjective`.)*

## Suggested Missing ACs

- **Accessibility (NFR-1):** the shell has zero serious or critical axe violations on every routed page. Today `tests/a11y/pages.spec.js` scans only Home, Results, not-found and Play responsibly. Games, Game detail, Check My Ticket, Cart and Sign in are not scanned.
- **Page titles (WCAG 2.4.2, Level A):** each route sets a distinct document title, such as "Results · Peach Grove Lottery". Today every page has the same title from `index.html`, and axe will not flag it. **This is a likely real defect.** Confirm with the PO whether it belongs in GAL-17 or a new story.
- **Visible focus (NFR-1):** every header, nav and footer link shows a visible focus indicator when reached by keyboard.
- **Helpline text:** the footer shows "1-800-GAMBLER", but no BR, FR or AC requires it. Either add an AC so it's protected, or note it as content that isn't a requirement.

## Existing coverage (for the test-generation step)

[tests/e2e/shell.spec.js](tests/e2e/shell.spec.js) already covers part of this story:

| AC | Covered today | Gap after rewrite |
|---|---|---|
| 1 | Brand + 5 nav links visible; Results link navigates | Other link destinations; `aria-current`; count's accessible name is checked but not its meaning |
| 2 | Collapsed state, `aria-expanded`, no horizontal scroll after opening (mobile only) | Keyboard toggle; menu closes after navigation; 2c desktop layout |
| 3 | Footer checked on `/` only | Every route in the list; X-1 decision |
| 4 | Heading + link home | API JSON 404 in a Playwright `request` spec (or move to GAL-27) |
| 5 | Landmarks + skip link focus | One-of-each landmark check |
| 6 | None | Manual case |

## Recommendation · Next Steps · Owners · Timeline

**Recommendation:** Don't generate new tests against the current wording. The Critical finding (AC 2, "usable") and two cross-story decisions (X-1, X-2) need a product answer first. All of them are small: a 15-minute Three Amigos session (PO + dev + tester), or a solo PO pass, can settle them.

| Next step | Owner | Timeline |
|---|---|---|
| Decide X-1 (blocked screen: exempt or defect) and X-2 (FR-22 API half: here or GAL-27) | Jarius Hayes (PO) | 2026-12-14 |
| Accept or edit the GWT rewrites and update GAL-17's description in Jira (this review never edits the tracker) | Jarius Hayes (PO) | 2026-12-14 |
| Decide where per-page titles belong (GAL-17 or a new story) | Jarius Hayes (PO) | 2026-12-14 |
| Generate tests: `/generate-tests-from-ac GAL-17` (automated: AC 1–5; manual: AC 6) | Jarius Hayes (QE) | After the above |

*Generated by Assert.IQ · review-acceptance-criteria · GAL-17. AI-assisted draft: the rewrites are proposals for PO review. Tracker write-back is `none`.*
