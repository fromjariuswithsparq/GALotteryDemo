// Traceability: GAL-36 (18+ age gate on first visit) · FR-17 · BR-6 · NFR-1.
import { test, expect } from '../fixtures/index.js';

test.use({ ageConfirmed: false });

test.describe('Age gate', { tag: ['@FR-17'] }, () => {
  test('first visit asks for age in a modal dialog', async ({ page }) => {
    await page.goto('/');
    const dialog = page.getByRole('dialog', { name: 'Are you 18 or older?' });
    await expect(dialog).toBeVisible();
    // Content behind the modal is inert: it cannot take focus.
    // (Playwright role queries still see inert nodes, so assert focusability instead.)
    const brandLink = page.getByRole('link', { name: 'Peach Grove Lottery home' });
    await brandLink.focus();
    await expect(brandLink).not.toBeFocused();
  });

  test('Yes is remembered on this device', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Yes, I am 18 or older' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Current jackpots' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Current jackpots' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('No blocks access and shows play-responsibly help', async ({ page }) => {
    await page.goto('/results');
    await page.getByRole('button', { name: 'No' }).click();
    await expect(page.getByRole('heading', { name: 'Sorry, you must be 18 or older' })).toBeVisible();
    await expect(page.getByText('1-800-GAMBLER')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Winning numbers' })).toHaveCount(0);
  });

  test('Escape does not dismiss the gate', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Are you 18 or older?' })).toBeVisible();
  });

  test('is operable by keyboard only', { tag: ['@walter'] }, async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Yes, I am 18 or older' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'No' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('#main')).toBeFocused();
  });

  test('open modal has no axe violations', { tag: ['@a11y', '@walter'] }, async ({ page, axe }) => {
    await page.goto('/');
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await axe('dialog')).toEqual([]);
  });
});
