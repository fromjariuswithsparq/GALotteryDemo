// Traceability: GAL-19 (shared Playwright fixtures) · AD-8.
//
// Convention for every spec in tests/**:
//   1. Header comment: `// Traceability: GAL-<key> (<story>) · FR-<n>[, …]`
//   2. Tags on each test: the FR IDs and persona, e.g. { tag: ['@FR-1', '@khiana'] }
//      Run one slice of coverage with: npx playwright test --grep @FR-1
import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const AGE_KEY = 'pg.ageConfirmed';

export const test = base.extend({
  // Option: specs that exercise the age gate set `test.use({ ageConfirmed: false })`.
  ageConfirmed: [true, { option: true }],

  page: async ({ page, ageConfirmed }, use) => {
    if (ageConfirmed) {
      await page.addInitScript((key) => window.localStorage.setItem(key, 'yes'), AGE_KEY);
    }
    await use(page);
  },

  // Runs axe with WCAG 2.2 AA rules and returns violations.
  axe: async ({ page }, use) => {
    await use(async (include) => {
      let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
      if (include) builder = builder.include(include);
      const { violations } = await builder.analyze();
      return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
    });
  },

  // TODO(GAL-38): `signedInPage` fixture lands with mock sign-in.
});

export { expect };

/** Asserts the page has no horizontal scrolling (NFR-2, 375px). */
export async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
