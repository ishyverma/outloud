import { expect, test } from '@playwright/test';

test('the solid toys start without a complaint', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/');
  await expect(page.locator('.gl').first()).toHaveAttribute('data-gl', 'on');
  await page.goto('/games/stack');
  await page.getByRole('button', { name: 'Push it' }).click();
  await expect(page.locator('.gl')).toHaveAttribute('data-gl', 'on');
  expect(problems).toEqual([]);
});

test('people who want less motion get the flat toys', async ({ browser }) => {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.gl-plain .drop').first()).toBeVisible();
  await expect(page.locator('.gl canvas')).toHaveCount(0);
  await context.close();
});

test('without WebGL the flat toys come back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      // biome-ignore lint/suspicious/noExplicitAny: standing in for every overload at once
      return /webgl/.test(String(a[0])) ? null : (real as any).apply(this, a);
    } as typeof real;
  });
  await page.goto('/');
  await expect(page.locator('.gl').first()).toHaveAttribute('data-gl', 'off');
  await expect(page.locator('.gl-plain .drop').first()).toBeVisible();
});
