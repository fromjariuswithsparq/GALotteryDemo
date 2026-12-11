# Lottery Demo (GALotteryDemo)

A basic lottery web app, loosely modeled on state-lottery sites, built as a demo
target for **Assert.IQ / Quality Intelligence**. Work is tracked in the Jira
project **GALotteryDemo** (key `GAL`).

> Demo only. Not affiliated with or endorsed by any state lottery. No real wagers.

## Stack

| Layer   | Tech                                        |
| ------- | ------------------------------------------- |
| Client  | React 19, React Router, Vite                |
| Server  | Express 5 (`/api/*`), serves the client     |
| Tests   | Vitest, Testing Library, jsdom              |
| Runtime | Node 24+ (see `.nvmrc`)                     |

## Getting started

```bash
npm install
cp .env.example .env   # then fill in ATLASSIAN_EMAIL / ATLASSIAN_API_KEY
npm run dev            # http://localhost:3000
```

`.env` is loaded natively by Node (`--env-file-if-exists`), so no `dotenv`
package is needed. It is gitignored. Never commit it.

## Scripts

| Command              | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `npm run dev`        | Express + Vite middleware (HMR) on one port               |
| `npm test`           | Run the test suite once                                   |
| `npm run test:watch` | Tests in watch mode                                       |
| `npm run build`      | Production client build to `dist/`                        |
| `npm start`          | Serve `dist/` + API in production mode (build first)      |
| `npm run test:e2e`   | Playwright e2e, API and axe suites (desktop + mobile)     |
| `npm run test:e2e:report` | Open the last Playwright HTML report                 |

## CI

`.github/workflows/ci.yml` runs on pushes to `master` and `feature/**`, on
PRs to `master`, and on demand. It has three jobs:

1. **unit**: Vitest plus a production build.
2. **e2e**: the Playwright suites against a pinned demo clock.
3. **quality-signal**: `scripts/ci/emit-qi-signal.mjs` turns the test results
   into an Assert.IQ four-layer payload (`.assert-iq/runs/<run_id>.json`) and
   writes a summary table to the run page. Any layer it can't measure yet is
   marked UNGRADED with a reason. This job never fails the build.

## Project layout

```
index.html          Vite entry HTML
src/                React client
  components/       Shared layout and UI
  pages/            Route-level pages
  test/setup.js     Vitest / jest-dom setup
server/
  app.js            Express app + /api routes (testable on its own)
  index.js          Starts the server (Vite in dev, dist/ in prod)
```

## Environment and secrets

- Server-only secrets (e.g. `ATLASSIAN_*`) are read from `process.env` in
  `server/` and must never be returned to the browser.
- Only variables prefixed `VITE_` are exposed to client code by Vite. Do not
  give secrets that prefix.

## Branching

Git flow style: feature branches (`feature/...`) off `master`, merged by PR.
Reference the Jira key (e.g. `GAL-12`) in branch names, commits and PRs.
