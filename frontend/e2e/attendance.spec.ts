import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Attendance', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('today attendance page loads', async ({ page }) => {
    await page.goto('/attendance');
    await expect(page.getByRole('heading', { name: 'Attendance' })).toBeVisible();
    await expect(page.getByRole('tab', { name: /today/i })).toBeVisible();
  });

  test('check-in button is visible', async ({ page }) => {
    await page.goto('/attendance/my');
    const checkIn = page.getByRole('button', { name: 'Check In' });
    await expect(checkIn).toBeVisible();
  });
});
