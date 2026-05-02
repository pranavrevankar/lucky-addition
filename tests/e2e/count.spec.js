import { test, expect } from '@playwright/test';

test('COUNT shows a "How many" prompt and 3 numeral options', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  await expect(page.locator('.prompt-bar')).toContainText(/How many/i);
  await expect(page.locator('[data-numeral]')).toHaveCount(3);
});

test('the number of object emojis matches the target', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  const target = await page.evaluate(() => window.__lucky.count.target);
  await expect(page.locator('.cnt-obj')).toHaveCount(target);
});

test('correct option celebrates and advances correct count', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  const target = await page.evaluate(() => window.__lucky.count.target);
  await page.locator(`[data-numeral="${target}"]`).click();
  await page.waitForTimeout(1500);
  const correct = await page.evaluate(() => window.__lucky.count.correct);
  expect(correct).toBe(1);
});

test('wrong option does not advance', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  const target = await page.evaluate(() => window.__lucky.count.target);
  const nums = await page.locator('[data-numeral]').evaluateAll((els) => els.map((e) => Number(e.dataset.numeral)));
  const wrong = nums.find((n) => n !== target);
  await page.locator(`[data-numeral="${wrong}"]`).click();
  await page.waitForTimeout(1200);
  const correct = await page.evaluate(() => window.__lucky.count.correct);
  expect(correct).toBe(0);
});

test('object changes between rounds (no two-in-a-row repeats)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  const obj1 = await page.evaluate(() => window.__lucky.count.object);
  const target = await page.evaluate(() => window.__lucky.count.target);
  await page.locator(`[data-numeral="${target}"]`).click();
  await page.waitForTimeout(1500);
  const obj2 = await page.evaluate(() => window.__lucky.count.object);
  expect(obj2).not.toBe(obj1);
});

test('six correct answers advance level', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#count');
  for (let i = 0; i < 6; i++) {
    const target = await page.evaluate(() => window.__lucky.count.target);
    await page.locator(`[data-numeral="${target}"]`).click();
    await page.waitForTimeout(1500);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.count.level).toBe(1);
});
