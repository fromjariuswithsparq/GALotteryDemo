// Traceability: GAL-17 (Peach Grove app shell) · FR-21, FR-22 · NFR-1, NFR-2, NFR-7.
// Also covers the scaffold smoke checks migrated from Testing Library (GAL-20).
import { test, expect, expectNoHorizontalScroll } from '../fixtures/index.js';

test.describe('App shell', { tag: ['@FR-21'] }, () => {
  test('shows the brand, main navigation and footer disclaimer', async ({ page, isMobile }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Peach Grove Lottery home' })).toBeVisible();
    if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Games', 'Results', 'Check My Ticket', 'Cart, 0 items', 'Sign in']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'Play responsibly' })).toBeVisible();
    await expect(footer).toContainText('Not affiliated with, or endorsed by, any state lottery');
    await expect(footer).toContainText('No real money');
  });

  test('has landmarks and a working skip link', { tag: ['@walter'] }, async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('navigates to Results from the header', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' }).click();
    await expect(page).toHaveURL(/\/results$/);
    await expect(page.getByRole('heading', { name: 'Winning numbers' })).toBeVisible();
  });

  test('unknown routes show a friendly not-found page', { tag: ['@FR-22'] }, async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('mobile menu collapses with no horizontal scroll', { tag: ['@khiana'] }, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile layout only');
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' })).toBeHidden();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expectNoHorizontalScroll(page);
  });
});
