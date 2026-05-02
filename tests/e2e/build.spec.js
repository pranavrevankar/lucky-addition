import { test, expect } from '@playwright/test';

test('BUILD shows initial level prompt, target on left, counter at 0 on right', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 2');
  await expect(page.locator('[data-role="target"]')).toHaveText('2');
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
  // L0 round 0 target = 2
  await page.locator('[data-action="add-block"]').click();
  await page.locator('[data-action="add-block"]').click();
  await page.waitForTimeout(2400);
  // L0 round 1 target = 5
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 5');
  await expect(page.locator('.counter')).toHaveText('0');
  await expect(page.locator('[data-role="target"]')).toHaveText('5');
});

test('completing all rounds advances level (persisted)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  const targets = [2, 5, 3, 7, 10]; // matches L0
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
