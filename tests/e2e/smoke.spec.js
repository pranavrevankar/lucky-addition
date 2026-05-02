import { test, expect } from '@playwright/test';

test('page loads and boots into the home scene', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-scene="home"]')).toBeVisible();
});
