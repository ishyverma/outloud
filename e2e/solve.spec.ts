import { expect, test } from '@playwright/test';

// These tests never call the AI, so they need no account and give the same result every time.
const ANSWER = `def spend_gift_card(prices, budget):
    seen = {}
    for i, p in enumerate(prices):
        if budget - p in seen:
            return [seen[budget - p], i]
        seen[p] = i
    return []
`;

test('a learner fails, takes a hint, solves it and sees their progress', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));

  await page.goto('/');
  await page.getByRole('link', { name: 'Spend the gift card' }).click();
  await page.locator('.cm-content').waitFor();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByText('Wrong answer', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Give me a hint' }).click();
  await expect(page.getByRole('button', { name: 'Bigger hint' })).toBeVisible();

  await page.locator('.cm-content').fill(ANSWER);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Accepted', { exact: true })).toBeVisible();

  await page.goto('/progress');
  await expect(page.getByText('Spend the gift card').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('every page fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  for (const path of ['/', '/problems/typo-distance', '/interview', '/progress']) {
    await page.goto(path);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});

test('submissions are private to the learner who made them', async ({ page, browser }) => {
  await page.goto('/problems/spend-the-gift-card');
  await page.locator('.cm-content').waitFor();
  const [reply] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/submissions')),
    page.getByRole('button', { name: 'Run', exact: true }).click(),
  ]);
  const { id } = await reply.json();
  const stranger = await browser.newContext();
  expect((await stranger.request.get(`/api/submissions/${id}`)).status()).toBe(404);
  await stranger.close();
});
