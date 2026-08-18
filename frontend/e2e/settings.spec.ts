import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Settings', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('settings page loads with sections', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Settings & Admin' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Company' })).toBeVisible();
  });

  test('settings has company profile section', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Company' }).click();
    await expect(page.getByText(/company/i)).toBeVisible();
  });

  test('theme toggle works', async ({ page }) => {
    await page.goto('/dashboard');
    const html = page.locator('html');

    const toggle = page.getByRole('button', { name: /switch to (dark|light|system) mode/i });
    await expect(toggle).toBeVisible();

    const hadDark = await html.evaluate((el) => el.classList.contains('dark'));
    await toggle.click();
    await page.waitForTimeout(300);
    const hasDark = await html.evaluate((el) => el.classList.contains('dark'));
    expect(hasDark).toBe(!hadDark);
  });
});
