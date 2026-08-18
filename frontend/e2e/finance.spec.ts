import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Finance', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('finance page loads with tabs', async ({ page }) => {
    await page.goto('/finance/overview');
    const nav = page.getByRole('navigation', { name: 'Finance sections' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Invoices' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Expenses' })).toBeVisible();
  });

  test('invoices tab works', async ({ page }) => {
    await page.goto('/finance/invoices');
    await expect(page.getByRole('heading', { name: 'Invoices' })).toBeVisible();
    await expect(
      page.locator('table').or(page.getByText('No invoices')).or(page.getByText('No results')),
    ).toBeVisible({ timeout: 15_000 });
  });
});
