import { test, expect } from '@playwright/test';

test('home screen shows four game tiles', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-tile]')).toHaveCount(4);
  await expect(page.locator('[data-tile="build"]')).toBeVisible();
  await expect(page.locator('[data-tile="lift"]')).toBeVisible();
  await expect(page.locator('[data-tile="add"]')).toBeVisible();
  await expect(page.locator('[data-tile="count"]')).toBeVisible();
});

test('tapping a tile routes to that game', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-tile="build"]').click();
  await expect(page).toHaveURL(/#build/);
  await expect(page.locator('[data-scene="build"]')).toBeVisible();
});

test('home button returns from a game to home', async ({ page }) => {
  await page.goto('/#build');
  await page.locator('.home-btn').click();
  await expect(page).toHaveURL(/#home/);
  await expect(page.locator('[data-scene="home"]')).toBeVisible();
});
