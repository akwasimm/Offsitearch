import { test, expect } from '@playwright/test';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('#email').fill('admin@studioerp.dev');
  await page.locator('#password').fill('Studio@2026');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe('Projects', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('projects list page loads', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(
      page.locator('[class*="project"]').or(page.getByText('No projects')).or(page.getByText('No results')),
    ).toBeVisible({ timeout: 15_000 });
  });

  test('New Project button is visible', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: 'New Project' }).first()).toBeVisible();
  });
});
