import { test, expect } from '@playwright/test';

test('quick-tap on gear shows mute toggle', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="gear"]').click();
  await expect(page.locator('[data-menu="quick"]')).toBeVisible();
  await expect(page.locator('[data-action="mute-toggle"]')).toBeVisible();
});

test('mute toggle persists state', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="gear"]').click();
  await page.locator('[data-action="mute-toggle"]').click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lucky.progress')));
  expect(stored.muted).toBe(true);
});

test('long-press gear (1.5s) opens full menu with reset and name', async ({ page }) => {
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  await expect(page.locator('[data-menu="full"]')).toBeVisible();
  await expect(page.locator('[data-action="reset-confirm"]')).toBeVisible();
  await expect(page.locator('[data-action="change-name"]')).toBeVisible();
});

test('reset progress requires confirmation and clears localStorage', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('lucky.progress', JSON.stringify({
    name: 'Lucky', build: { level: 3 }, lift: { level: 2 }, add: { level: 1 }, count: { level: 4 }, muted: false,
  })));
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-action="reset-confirm"]').click();
  const stored = await page.evaluate(() => localStorage.getItem('lucky.progress'));
  expect(stored).toBeNull();
});

test('change name updates title', async ({ page }) => {
  await page.goto('/');
  const gear = page.locator('[data-action="gear"]');
  await gear.dispatchEvent('pointerdown');
  await page.waitForTimeout(1700);
  await gear.dispatchEvent('pointerup');
  page.once('dialog', (d) => d.accept('Sam'));
  await page.locator('[data-action="change-name"]').click();
  await expect(page.locator('.title')).toContainText('SAM');
});
