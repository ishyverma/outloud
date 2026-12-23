import { expect, test } from '@playwright/test';

test.use({ actionTimeout: 6000 });

test('the path leads from a stop to a problem, on a phone', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto('/learn');
  await expect(page.getByRole('heading', { level: 2, name: 'Arrays and hashing' })).toBeVisible();
  const stop = page.getByRole('button', { name: 'Arrays and hashing, part 1', exact: true });
  await stop.click();
  await expect(page.getByText('Part 1 of 5')).toBeVisible();
  // Escape and a press anywhere else both put the card away.
  await page.keyboard.press('Escape');
  await expect(page.getByText('Part 1 of 5')).toBeHidden();
  await stop.click();
  await page.getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/problems\/same-ticket-twice/);
  // A problem gets the whole screen.
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  expect(problems).toEqual([]);
});

test('the welcome asks two things and suggests where to start', async ({ page }) => {
  await page.goto('/start');
  await page.getByRole('button', { name: 'Get started' }).click();
  const next = page.getByRole('button', { name: 'Continue' });
  await expect(next).toBeDisabled();
  await page.getByText('An interview is coming').click();
  await next.click();
  await page.getByText('I practise a lot').click();
  await next.click();
  await expect(page.getByText("Here's what I'd do.")).toBeVisible();
  await page.getByRole('link', { name: 'Start with the first one' }).click();
  await expect(page).toHaveURL(/interview$/);
});

test('leaving a game halfway asks first', async ({ page }) => {
  await page.goto('/games/race');
  await page.locator('.key').first().click();
  await page.getByRole('button', { name: 'Leave the game' }).click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Leave the game' }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL(/games$/);
});
