import { test, expect } from '@playwright/test';

test('BUILD progress survives reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#build');
  for (const t of [2, 5, 3, 7, 10]) {
    for (let i = 0; i < t; i++) {
      await page.locator('[data-action="add-block"]').click();
    }
    await page.waitForTimeout(2400);
  }
  await page.reload();
  // L1 first round target = 4
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 4');
});

test('LIFT progress survives reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  for (let i = 0; i < 6; i++) {
    const t = await page.evaluate(() => window.__lucky.lift.target);
    await page.locator(`[data-numeral="${t}"]`).click();
    await page.waitForTimeout(1500);
  }
  await page.reload();
  await page.waitForSelector('[data-numeral]');
  // L1 pool is 1..5
  const nums = await page.locator('[data-numeral]').evaluateAll((els) => els.map((e) => Number(e.dataset.numeral)));
  expect(nums.every((n) => n <= 5)).toBe(true);
});

test('reset menu wipes progress for all four games', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 4 }, lift: { level: 4 }, add: { level: 4 }, count: { level: 4 }, muted: false,
  })));
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-action="reset-confirm"]').click();
  await page.goto('/#build');
  await expect(page.locator('.prompt-bar')).toContainText('Build a tower of 2'); // L0[0]
});
