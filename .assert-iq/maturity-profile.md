# Quality Intelligence Maturity Profile

<!-- markdownlint-disable MD033 -->
<!--
HOW TO USE THIS FILE
====================
1. Work through the checklist under "Rationale" — check every indicator
   that genuinely applies to your team today.
2. Count checked boxes to guide your tier choice (see the tier guide below).
3. Set the tier in this file AND in .assert-iq/config.yaml (maturity.tier).
4. Fill in the Effective and Re-evaluation dates.
5. Capture your rationale in plain language — 2–5 sentences is enough.
6. Get sign-off from the roles in the Approval section.
7. Re-run this file as a workspace prompt quarterly, or when a re-evaluation
   trigger fires, to keep the tier current.

TIER QUICK GUIDE
================
  early   → 0–4 indicators checked, or brand-new team / greenfield repo.
             Safest starting point. Agentic Healing disabled.
  mid     → 5–8 indicators checked, stable-but-maturing delivery.
             Healing operates in suggest-only mode.
  higher  → 9+ indicators checked, strong governance and signal pipeline.
             Full pack including autonomous healing within retry bounds.

When in doubt, choose the tier below where you think you are.
You can promote one tier at a time as indicators are established.
-->

## Current tier

**Tier**: `mid`  *(options: early | mid | higher)*

**Effective**: `2026-12-11`
**Re-evaluation due**: `2027-03-11` *(90 days from Effective)*

## Rationale

<!-- Replace the placeholder text below with 2–5 sentences explaining why
this tier was chosen for your team. Cite specific evidence where possible
(e.g. "We have no regression suite yet", "We run Playwright on every PR but
have no risk-based release process"). This text is read by the agent to
calibrate behavior. -->

> GALotteryDemo runs Vitest and Playwright (desktop + mobile, with axe) on every
> push and PR to `master` and `feature/**`, publishes JUnit/HTML reports, and emits a
> structured four-layer QI payload as a CI artifact (GAL-22). Every spec and
> production module carries a `// Traceability: GAL-<n> · FR-<n>` header, and all
> AI-generated work goes through human review. That is five indicators, which
> fits `mid`, and `mid` is needed for the release-confidence read GAL-23 asks for.
> It is not `higher`: the repo is days old, so there is no escape, containment
> or flake history, and no cross-functional release governance.

### Indicators present *(check every one that genuinely applies today)*

**Foundation**
- [ ] Working agreements documented and followed by the whole team
- [ ] Definition of Ready in active use on incoming work items
- [ ] Definition of Done in active use at the story/PR level

**Test signal**
- [x] Regression suite exists and runs automatically on every PR
- [x] Test results are visible to the whole team (dashboard, CI summary, etc.)
- [x] Requirement-to-test traceability present in any form (comments, matrix, tags)

**Quality metrics**
- [ ] Defect containment rate tracked and reviewed at cadence
- [ ] Escape rate (defects found in prod) tracked and reviewed at cadence
- [ ] Environment stability (flake rate, infra failures) tracked

**Release governance**
- [ ] Risk-based release decisions documented and followed
- [ ] Cross-functional release governance in place (QE, Eng, Product, Ops)
- [ ] Release confidence synthesized from multiple signal sources

**Advanced / AI-assisted**
- [ ] Telemetry or observability signals inform delivery prioritization
- [x] AI-assisted delivery with governance and human review gates in place
- [x] Signal pipeline emits structured outcome data to a queryable sink

### Indicators absent *(gaps preventing a higher tier)*

<!-- List the specific indicators above that are not yet true for your team.
Be honest — this is the basis for a realistic promotion path. -->

- Working agreements, Definition of Ready and Definition of Done are not written down (single-person demo team)
- Defect containment and escape rate are not tracked; nothing has reached production
- Flake rate is reported per CI run (retries counted as flaky) but not trended over time
- No documented risk-based release process or cross-functional release governance
- No telemetry or observability feeding prioritization (no deployed environment)
- The signal sink is a CI artifact, not a queryable store

### What would shift this tier up

<!-- List the 2–4 changes that, once true, would justify re-evaluating to
the next tier. These become your quality improvement backlog items. -->

- 30+ days of CI signal history with flake rate trended and under 2%
- Release confidence produced and recorded for every PR for 2+ sprints, with verdicts calibrated (`/calibration-report`)
- Definition of Done that includes the four-layer read, adopted by the team
- A queryable signal sink, or escape tracking once a real client environment exists

## Tier behavior summary

The table below shows what the pack does at each tier. The **This tier** column
reflects your current selection above. Update it when the tier changes.

| Behavior | This tier |
|---|---|
| Foundation + traceability + manual generation | enabled |
| Automated test generation | enabled |
| Risk assessment on PRs | enabled |
| Agentic Healing | enabled, suggest-only (no auto-commit) |
| Dreaming (memory consolidation) | gate nudge at session start, user-run |
| Release confidence reports | enabled |
| Routing classifier flags manual ACs as automation candidates | disabled (higher only) |
| Manual fallback produced even when AC routes to automation | disabled (early only) |

*Update the "This tier" column to reflect the behavior for your chosen tier.*

## Re-evaluation triggers

Re-evaluate the tier ahead of schedule when any of these occur — do not wait
for the quarterly date:

- Compliance posture changes (new regime added or removed)
- New tooling adopted that materially changes signal availability
- Team composition changes by more than 30%
- Sustained escape-rate change (up or down) over 2 consecutive release cycles
- Major architectural shift (e.g. monolith to microservices, platform migration)
- Agentic Healing repeatedly hitting its retry bound — may indicate over-promotion
- The GEO-Comply geolocation check ships, or the BRD scope for geolocation changes
- The demo is handed to a real client team (team composition changes 100%)

## Approval

| Role | Name | Date | Notes |
|------|------|------|-------|
| QI / Assert.IQ sponsor | `Jarius Hayes` | `5/18/2026` | |
| QE lead | `<name>` | `<date>` | |
| Engineering lead | `<name>` | `<date>` | |
| Delivery lead / EM | `<name>` | `<date>` | |

*Re-approve on tier promotion/demotion or when a re-evaluation trigger fires.*
