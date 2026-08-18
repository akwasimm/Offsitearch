import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('dashboard loads with greeting and stat cards', async ({ page }) => {
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByText('Total Employees').or(page.getByText('Active Projects'))).toBeVisible();
  });

  test('dashboard has quick action buttons', async ({ page }) => {
    await expect(
      page.getByText('Apply leave').or(page.getByText('New project')).or(page.getByText('New invoice')),
    ).toBeVisible();
  });
});
