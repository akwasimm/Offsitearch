import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('sidebar nav items are visible', async ({ page }) => {
    const navItems = ['Dashboard', 'Projects', 'Tasks', 'Attendance', 'Leaves', 'Finance', 'Settings'];
    for (const item of navItems) {
      await expect(page.getByRole('link', { name: item }).first()).toBeVisible();
    }
  });

  test('navigates to attendance page', async ({ page }) => {
    await page.getByRole('link', { name: 'Attendance' }).first().click();
    await expect(page).toHaveURL(/\/attendance/);
  });

  test('navigates to projects page', async ({ page }) => {
    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page).toHaveURL(/\/projects/);
  });

  test('navigates to finance page', async ({ page }) => {
    await page.getByRole('link', { name: 'Finance' }).first().click();
    await expect(page).toHaveURL(/\/finance/);
  });

  test('responsive mobile nav opens sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard');

    const menuButton = page.getByRole('button', { name: 'Open menu' });
    await expect(menuButton).toBeVisible();

    await menuButton.click();
    await expect(page.getByRole('link', { name: 'Dashboard' }).first()).toBeVisible();
  });
});
