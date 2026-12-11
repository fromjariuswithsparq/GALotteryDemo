// Traceability: GAL-19 (Playwright test framework) · AD-8 · ADR §6.2–6.3.
import { defineConfig, devices } from '@playwright/test';

export const DEMO_NOW = '2026-12-11T17:00:00Z'; // Friday 12:00 PM ET
const PORT = 3100;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0, // a pass after a retry is reported as "flaky", never silently green
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ['json', { outputFile: 'reports/playwright.json' }], // read by scripts/ci/emit-qi-signal.mjs
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    timezoneId: 'America/New_York',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 } },
      testIgnore: ['**/api/**'], // API specs are viewport-independent
    },
  ],
  webServer: {
    command: 'node server/index.js',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 60_000,
    env: { PORT: String(PORT), DEMO_NOW },
  },
});
