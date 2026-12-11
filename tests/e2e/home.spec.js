// Traceability: GAL-28 (home: latest results, jackpots, next draw) · FR-1, FR-3 · BR-1 · persona Khiana.
import { test, expect, expectNoHorizontalScroll } from '../fixtures/index.js';

test.describe('Home page', { tag: ['@FR-1', '@FR-3', '@khiana'] }, () => {
  test('shows jackpots for the two jackpot games', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Current jackpots' })).toBeVisible();
    await expect(page.getByTestId('jackpot-big-peach-jackpot')).toContainText(/\$\d+(\.\d)? Million/);
    await expect(page.getByTestId('jackpot-grove-5')).toContainText(/\$\d{3},\d{3}/);
    await expect(page.getByTestId('jackpot-big-peach-jackpot')).toContainText('Next draw Fri, Dec 11, 11:00 PM ET');
  });

  test('shows one card per game with the latest numbers from the API', async ({ page, request }) => {
    const { games } = await (await request.get('/api/games')).json();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(4);
    for (const g of games) {
      const card = page.getByTestId(`game-card-${g.slug}`);
      await expect(card.getByRole('heading', { name: g.name })).toBeVisible();
      for (const n of g.latestDraw.numbers) await expect(card.getByTestId('draw-numbers')).toContainText(String(n));
    }
  });

  test('labels numbers for screen readers, including the Peach Ball', { tag: ['@walter'] }, async ({ page, request }) => {
    const { games } = await (await request.get('/api/games')).json();
    const big = games.find((g) => g.slug === 'big-peach-jackpot').latestDraw;
    await page.goto('/');
    const card = page.getByTestId('game-card-big-peach-jackpot');
    await expect(card.locator('.sr-only').first()).toHaveText(
      `Big Peach Jackpot, December 8, 2026: ${big.numbers.join(', ')}, Peach Ball ${big.bonus}`,
    );
    await expect(card.locator('.ball-bonus')).toHaveText(String(big.bonus));
  });

  test('Pick 3 card shows the Evening draw and the next Midday draw', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('game-card-peach-pick-3');
    await expect(card).toContainText('December 10, 2026 · Evening');
    await expect(card).toContainText('Next draw: Fri, Dec 11, 12:29 PM ET (Midday)');
  });

  test('cards link to the game page and Check My Ticket', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('game-card-grove-5');
    await expect(card.getByRole('link', { name: 'About Grove 5' })).toHaveAttribute('href', '/games/grove-5');
    await expect(card.getByRole('link', { name: 'Check my ticket for Grove 5' })).toHaveAttribute(
      'href',
      '/check?game=grove-5',
    );
  });

  test('shows an announced error when the API fails', async ({ page }) => {
    await page.route('**/api/games', (route) => route.fulfill({ status: 500, body: '{}' }));
    await page.goto('/');
    await expect(page.getByRole('alert')).toHaveText(/couldn't load the latest results/);
  });

  test('fits a 375px screen without horizontal scrolling', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile layout only');
    await page.goto('/');
    await expect(page.getByTestId('game-card-grove-5')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
