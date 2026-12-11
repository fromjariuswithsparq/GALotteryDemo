// Traceability: GAL-29 (results with game and date filters) · FR-2, FR-3, FR-4 · BR-2 · persona Betty.
import { test, expect, expectNoHorizontalScroll } from '../fixtures/index.js';

test.describe('Results page', { tag: ['@FR-2', '@FR-4', '@betty'] }, () => {
  test('defaults to all games for the last 7 days, newest first', async ({ page }) => {
    await page.goto('/results');
    await expect(page.getByText('Showing the last 7 days, newest first')).toBeVisible();
    const rows = page.getByTestId('result-row');
    await expect(rows).toHaveCount(31);
    await expect(rows.first()).toContainText('December 10, 2026');
    await expect(rows.last()).toContainText('December 5, 2026');
  });

  test('filters by game and reflects it in the URL', async ({ page }) => {
    await page.goto('/results');
    await page.getByLabel('Game').selectOption('peach-pick-4');
    await expect(page).toHaveURL(/\?game=peach-pick-4$/);
    const rows = page.getByTestId('result-row');
    await expect(rows).toHaveCount(12);
    for (const text of await rows.allInnerTexts()) expect(text).toContain('Peach Pick 4');
  });

  test('filters by date and survives a reload', async ({ page }) => {
    await page.goto('/results?game=peach-pick-3');
    await page.getByLabel('Draw date').fill('2026-12-01');
    await expect(page).toHaveURL(/game=peach-pick-3&date=2026-12-01/);
    await expect(page.getByTestId('result-row')).toHaveCount(2);
    await page.reload();
    await expect(page.getByLabel('Game')).toHaveValue('peach-pick-3');
    await expect(page.getByLabel('Draw date')).toHaveValue('2026-12-01');
    await expect(page.getByText('Showing draws on December 1, 2026')).toBeVisible();
    await expect(page.getByTestId('result-row').first()).toContainText('Evening');
  });

  test('shows "No draws found" when nothing matches', async ({ page }) => {
    await page.goto('/results?game=big-peach-jackpot&date=2026-12-07'); // a Monday
    await expect(page.getByRole('status')).toHaveText('No draws found.');
  });

  test('rejects a future date with a clear message', async ({ page }) => {
    await page.goto('/results?date=2026-12-25');
    await expect(page.getByRole('alert')).toHaveText('That date is in the future. No draws yet.');
    await expect(page.getByLabel('Draw date')).toHaveAttribute('max', '2026-12-11');
  });

  test('filters are labelled and keyboard operable', { tag: ['@walter'] }, async ({ page }) => {
    await page.goto('/results');
    await page.getByLabel('Game').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page).toHaveURL(/\?game=peach-pick-3$/);
    await expect(page.getByLabel('Draw date')).toBeVisible();
  });

  test('fits a 375px screen without horizontal scrolling', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile layout only');
    await page.goto('/results');
    await expect(page.getByTestId('result-row').first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
