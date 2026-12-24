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

  await page.goto('/learn');
  await page.getByRole('button', { name: 'All problems' }).click();
  await page.getByRole('searchbox').fill('gift card');
  await page.getByRole('listitem').getByRole('link', { name: 'Spend the gift card' }).click();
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
  for (const path of [
    '/',
    '/play',
    '/play/practice',
    '/leaderboard',
    '/you',
    '/learn',
    '/sprint',
    '/start',
    '/streak',
    '/games',
    '/games/match',
    '/games/bug',
    '/games/order',
    '/games/find',
    '/games/stack',
    '/games/walk',
    '/games/race',
    '/daily',
    '/problems/typo-distance',
    '/interview',
    '/privacy',
    '/progress',
  ]) {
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

test('a visitor can try the game on the front page without an account', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 3; i++) {
    await page.locator('.option').first().click();
    await expect(page.locator('.option[data-state="right"]')).toHaveCount(1);
    if (i < 2) await page.getByRole('button', { name: 'Next question' }).click();
  }
  await expect(page.getByRole('link', { name: 'Now against someone' })).toBeVisible();
  // Only a taste: it makes no account and stores nothing.
  expect((await page.context().cookies()).filter((c) => c.name !== 'tz')).toEqual([]);
});

test('a sprint can be shared, and a friend gets the same questions', async ({ page, browser }) => {
  const [started] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/sprints')),
    page
      .goto('/sprint')
      .then(() => page.getByRole('button', { name: 'Start', exact: true }).click()),
  ]);
  const mine = await started.json();
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole('button', { name: 'Again' }).isVisible()) break;
    const option = page.locator('.option:not(:disabled)').first();
    await option.click({ timeout: 2500 }).catch(() => {});
    await page.waitForTimeout(100);
  }
  await expect(page.getByRole('heading', { name: 'What you can learn from it' })).toBeVisible();

  const context = await browser.newContext();
  const friend = await context.newPage();
  await friend.goto(`/beat/${mine.id}`);
  const [theirs] = await Promise.all([
    friend.waitForResponse((r) => r.url().endsWith('/api/sprints')),
    friend.getByRole('button', { name: 'Start', exact: true }).click(),
  ]);
  expect((await theirs.json()).questions).toEqual(mine.questions);
  await context.close();
});
