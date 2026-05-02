import { test, expect } from '@playwright/test';

test('BUILD shows initial level prompt and counter at 0', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 2');
  await expect(page.locator('.counter')).toHaveText('0');
});

test('tapping the add button increments counter and adds a block', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await page.locator('[data-action="add-block"]').click();
  await expect(page.locator('.counter')).toHaveText('1');
  await expect(page.locator('.block')).toHaveCount(1);
});

test('reaching the target advances to the next round', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await page.locator('[data-action="add-block"]').click();
  await page.locator('[data-action="add-block"]').click();
  await page.waitForTimeout(2400);
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 3');
  await expect(page.locator('.counter')).toHaveText('0');
});

test('completing all rounds advances level (persisted)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  const targets = [2, 3, 2, 3, 4];
  for (const t of targets) {
    for (let i = 0; i < t; i++) {
      await page.locator('[data-action="add-block"]').click();
    }
    await page.waitForTimeout(2400);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.build.level).toBe(1);
});

test('tapping past target is disabled before transition', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await page.locator('[data-action="add-block"]').click();
  await page.locator('[data-action="add-block"]').click();
  await expect(page.locator('[data-action="add-block"]')).toBeDisabled();
});
