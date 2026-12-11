// Traceability: GAL-17, GAL-28, GAL-29 (axe scans per story) · NFR-1 (WCAG 2.2 AA) · persona Walter.
import { test, expect } from '../fixtures/index.js';

for (const [name, path, ready] of [
  ['home', '/', 'Current jackpots'],
  ['results', '/results', 'Winning numbers'],
  ['not found', '/nope', 'Page not found'],
  ['play responsibly', '/play-responsibly', 'Play responsibly'],
]) {
  test(`${name} page has no axe violations`, { tag: ['@a11y', '@walter'] }, async ({ page, axe }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: ready, exact: true })).toBeVisible();
    expect(await axe()).toEqual([]);
  });
}
