#!/usr/bin/env node
// Traceability: GAL-22 (CI pipeline with published reports) · QI signal-emission guidance.
//
// Builds a QI outcome payload (.assert-iq/signal-schema.json) from this CI run and:
//   - writes it to .assert-iq/runs/<run_id>.json (signals.sink.type = file)
//   - appends a four-layer summary to the GitHub Actions job summary
//
// Rules: a layer we cannot measure in CI is reported UNGRADED with a reason, never
// guessed. The release decision is a band built from the four layers, not one number.
// Non-blocking: this script always exits 0 so it can never fail the build.
// No secrets are read or written.

import { execSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const env = process.env;
const ungraded = {};

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function sh(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function maturityTier() {
  const cfg = join(root, '.assert-iq', 'config.yaml');
  if (!existsSync(cfg)) {
    ungraded.maturity_tier = 'config.yaml not in this checkout; defaulted to "early"';
    return 'early';
  }
  const m = readFileSync(cfg, 'utf8').match(/^maturity:\s*\n\s+tier:\s*"?(early|mid|higher)"?/m);
  return m ? m[1] : 'early';
}

// ---- Change layer -----------------------------------------------------------
function changeLayer() {
  const base = env.QI_BASE_SHA && !/^0+$/.test(env.QI_BASE_SHA) ? env.QI_BASE_SHA : 'HEAD~1';
  const numstat = sh(`git diff --numstat ${base}...HEAD`) ?? sh(`git diff --numstat ${base} HEAD`);
  if (numstat === null) {
    ungraded.change = `could not diff against ${base} (shallow clone or first commit)`;
    return {};
  }
  const rows = numstat.split('\n').filter(Boolean).map((l) => l.split('\t'));
  const churn = rows.reduce((n, [a, d]) => n + (Number(a) || 0) + (Number(d) || 0), 0);
  const areas = [...new Set(rows.map(([, , f]) => f.split('/')[0]).filter(Boolean))].sort();
  ungraded.late_changes = 'no release-freeze window configured';
  return { files_changed: rows.length, services_touched: areas, churn_lines: churn };
}

// ---- Protection + Trust layers ----------------------------------------------
function testResults() {
  const pw = readJson(join(root, 'reports', 'playwright.json'));
  const vt = readJson(join(root, 'reports', 'vitest.json'));
  const r = { executed: 0, failed: 0, flaky: 0, skipped: 0, sources: [] };
  if (pw?.stats) {
    const s = pw.stats;
    r.executed += (s.expected ?? 0) + (s.unexpected ?? 0) + (s.flaky ?? 0);
    r.failed += s.unexpected ?? 0;
    r.flaky += s.flaky ?? 0;
    r.skipped += s.skipped ?? 0;
    r.sources.push('playwright');
  } else {
    ungraded.playwright = 'no Playwright JSON report found';
  }
  if (vt) {
    r.executed += (vt.numPassedTests ?? 0) + (vt.numFailedTests ?? 0);
    r.failed += vt.numFailedTests ?? 0;
    r.skipped += (vt.numPendingTests ?? 0) + (vt.numTodoTests ?? 0);
    r.sources.push('vitest');
  } else {
    ungraded.vitest = 'no Vitest JSON report found';
  }
  return r;
}

function traceabilityPct() {
  const files = [
    ...walk(join(root, 'tests')),
    ...walk(join(root, 'server')),
    ...walk(join(root, 'src')),
  ].filter((f) => /\.(spec|test)\.(js|jsx|mjs|ts|tsx)$/.test(f));
  if (!files.length) return { pct: undefined, files: [] };
  const missing = files.filter((f) => !/Traceability:\s*GAL-\d+/.test(readFileSync(f, 'utf8')));
  const pct = Math.round(((files.length - missing.length) / files.length) * 1000) / 10;
  return { pct, total: files.length, missing: missing.map((f) => relative(root, f).replaceAll('\\', '/')) };
}

// ---- Build payload ------------------------------------------------------------
const tests = testResults();
const trace = traceabilityPct();
const change = changeLayer();
ungraded.coverage_pct = 'no coverage instrumentation yet (needs an approved dev dependency)';
ungraded.blocked_count = 'no test-management integration in CI';
ungraded.env_uptime_pct = 'ephemeral CI environment; no uptime telemetry';
ungraded.outcome = 'Jira defects and production telemetry are not wired into CI yet';

const protection = { tests_executed: tests.executed };
if (trace.pct !== undefined) protection.traceability_pct = trace.pct;
const trust = { flaky_count: tests.flaky };

// Decision: a band from the layers, never a single number.
// red   → any failing test (protection broken)
// amber → all green, but flaky tests or an UNGRADED layer limit confidence
// green → only when every layer is graded and strong (not reachable until Outcome is wired)
let band = 'green';
const reasons = [];
if (tests.failed > 0) {
  band = 'red';
  reasons.push(`${tests.failed} failing test(s)`);
}
if (band !== 'red' && tests.flaky > 0) {
  band = 'amber';
  reasons.push(`${tests.flaky} flaky test(s) passed only on retry`);
}
if (band !== 'red' && tests.executed === 0) {
  band = 'red';
  reasons.push('no test results were produced');
}
if (band === 'green' && ungraded.outcome) {
  band = 'amber';
  reasons.push('Outcome layer is UNGRADED');
}

const payload = {
  run_id: env.GITHUB_RUN_ID ? `gh-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT ?? 1}` : `local-${Date.now()}`,
  commit_sha: env.GITHUB_SHA ?? sh('git rev-parse HEAD') ?? 'unknown',
  branch: env.GITHUB_HEAD_REF || env.GITHUB_REF_NAME || sh('git rev-parse --abbrev-ref HEAD') || 'unknown',
  pr_id: env.QI_PR_NUMBER ? String(env.QI_PR_NUMBER) : null,
  maturity_tier: maturityTier(),
  layers: {
    change,
    protection,
    trust,
    outcome: {},
    decision: { release_confidence: band, mitigation_required: band === 'red' },
  },
  // Extra context (allowed by the schema): why each gap is UNGRADED, and what drove the band.
  ungraded_reasons: ungraded,
  decision_reasons: reasons,
  emitted_at: new Date().toISOString(),
};

// Minimal schema check (required fields) without adding a validator dependency.
for (const key of ['run_id', 'commit_sha', 'maturity_tier']) {
  if (!payload[key]) console.warn(`[qi-signal] missing required field: ${key}`);
}

try {
  const dir = join(root, '.assert-iq', 'runs');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${payload.run_id}.json`);
  writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`[qi-signal] wrote ${relative(root, file)}`);
} catch (e) {
  console.warn(`[qi-signal] could not write payload: ${e.message}`);
}

const icon = { green: '🟢', amber: '🟠', red: '🔴' }[band];
const ug = (k) => (ungraded[k] ? `UNGRADED: ${ungraded[k]}` : '');
const summary = `## QI outcome signal ${icon} ${band.toUpperCase()}

| Layer | Evidence | Notes |
| --- | --- | --- |
| Change risk | ${change.files_changed ?? '–'} files, ${change.churn_lines ?? '–'} lines changed in ${(change.services_touched ?? []).join(', ') || '–'} | ${ug('change')} |
| Protection strength | ${tests.executed} tests run (${tests.sources.join(' + ') || 'none'}), ${tests.failed} failed; traceability ${trace.pct ?? '–'}% of ${trace.total ?? 0} test files | ${ug('coverage_pct')} |
| Signal trustworthiness | ${tests.flaky} flaky (passed on retry), ${tests.skipped} skipped | ${ug('env_uptime_pct')} |
| Outcome evidence | – | ${ug('outcome')} |

**Decision confidence:** ${band}${reasons.length ? ` (${reasons.join('; ')})` : ''}. Maturity tier: \`${payload.maturity_tier}\`.
${trace.missing?.length ? `\nTest files missing a \`Traceability: GAL-…\` header: ${trace.missing.map((m) => `\`${m}\``).join(', ')}\n` : ''}
_This summary is advisory at the \`early\` tier. A human review gate is still required before merge._
`;

if (env.GITHUB_STEP_SUMMARY) {
  try {
    appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  } catch {
    /* non-blocking */
  }
} else {
  console.log(summary);
}
process.exit(0);
