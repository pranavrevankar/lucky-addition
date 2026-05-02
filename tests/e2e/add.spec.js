import { test, expect } from '@playwright/test';

test('ADD shows pre-filled bricks and the equation', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  await expect(page.locator('.equation')).toBeVisible();
  const a = await page.evaluate(() => window.__lucky.add.a);
  await expect(page.locator('.brick.fixed')).toHaveCount(a);
});

test('tapping add-brick fills bricks and completes equation', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  for (let i = 0; i < b; i++) {
    await page.locator('[data-action="add-brick"]').click();
  }
  await expect(page.locator('.eq-answer')).toHaveText(String(a + b));
});

test('completing 5 free-tap rounds advances level', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#add');
  for (let r = 0; r < 5; r++) {
    const b = await page.evaluate(() => window.__lucky.add.b);
    for (let i = 0; i < b; i++) {
      await page.locator('[data-action="add-brick"]').click();
    }
    await page.waitForTimeout(1900);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.add.level).toBe(1);
});

test('multiple-choice mode at level 3', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 0 }, lift: { level: 0 }, add: { level: 3 }, count: { level: 0 }, muted: false,
  })));
  await page.goto('/#add');
  await expect(page.locator('[data-choice]')).toHaveCount(3);
  const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  await page.locator(`[data-choice="${a + b}"]`).click();
  await page.waitForTimeout(2200);
  const next = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
  expect(`${next.a},${next.b}`).not.toBe(`${a},${b}`);
});

test('ADD never produces sums above 10', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 0 }, lift: { level: 0 }, add: { level: 4 }, count: { level: 0 }, muted: false,
  })));
  await page.goto('/#add');
  for (let i = 0; i < 10; i++) {
    const { a, b } = await page.evaluate(() => ({ a: window.__lucky.add.a, b: window.__lucky.add.b }));
    expect(a + b).toBeLessThanOrEqual(10);
    await page.locator(`[data-choice="${a + b}"]`).click();
    await page.waitForTimeout(1900);
  }
});
