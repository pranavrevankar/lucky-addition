import { test, expect } from '@playwright/test';

test('LIFT shows three numerals at level 0', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  await expect(page.locator('[data-numeral]')).toHaveCount(3);
  await expect(page.locator('.prompt-bar')).toContainText(/Lift the/i);
});

test('correct tap increments correct count', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  const target = await page.evaluate(() => window.__lucky.lift.target);
  await page.locator(`[data-numeral="${target}"]`).click();
  await page.waitForTimeout(1500);
  const correctCount = await page.evaluate(() => window.__lucky.lift.correct);
  expect(correctCount).toBe(1);
});

test('wrong tap does not increment correct count', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  const target = await page.evaluate(() => window.__lucky.lift.target);
  const numerals = await page.locator('[data-numeral]').evaluateAll((els) =>
    els.map((e) => Number(e.dataset.numeral))
  );
  const wrong = numerals.find((n) => n !== target);
  await page.locator(`[data-numeral="${wrong}"]`).click();
  await page.waitForTimeout(1200);
  const correct = await page.evaluate(() => window.__lucky.lift.correct);
  expect(correct).toBe(0);
});

test('six correct answers advance level', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('lucky.progress'));
  await page.goto('/#lift');
  for (let i = 0; i < 6; i++) {
    const target = await page.evaluate(() => window.__lucky.lift.target);
    await page.locator(`[data-numeral="${target}"]`).click();
    await page.waitForTimeout(1500);
  }
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.lift.level).toBe(1);
});
