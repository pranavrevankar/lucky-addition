import { test, expect } from '@playwright/test';

test('page loads and boots', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#app')).toHaveText('boot ok');
});
