import { expect, type Page, test } from '@playwright/test';
import { type Round, roundsFor } from '../apps/web/lib/arcade/rounds';
import { seedFrom } from '../packages/problems/src/rng';

const shots = process.env.SHOTS;
const look = (page: Page, name: string) =>
  shots ? page.screenshot({ path: `${shots}/${name}.png` }) : undefined;

/** Plays one round the way a person would, by reading the page and pressing things. */
async function solve(page: Page, r: Round) {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  if (r.kind === 'match')
    for (const [cue, answer] of r.pairs) {
      await button(cue).click();
      await button(answer).click();
    }
  if (r.kind === 'bug') await page.getByRole('button', { name: `Line ${r.bug.bug + 1}:` }).click();
  if (r.kind === 'order') {
    for (const [i] of r.program.lines.entries()) await page.locator(`[data-tile="${i}"]`).click();
    await button('Run it').click();
  }
  if (r.kind === 'find') {
    let [lo, hi] = [0, r.cards.length - 1];
    for (;;) {
      const mid = (lo + hi) >> 1;
      await button(`Card ${mid + 1}`).click();
      const n = r.cards[mid] as number;
      if (n === r.target) break;
      if (n < r.target) lo = mid + 1;
      else hi = mid - 1;
      await look(page, 'find-half');
    }
  }
  if (r.kind === 'stack')
    for (const [i, m] of r.moves.entries()) {
      await button({ push: 'Push it', pop: 'Pop the top', broken: "Doesn't fit" }[m]).click();
      if (i === 2) {
        await page.waitForTimeout(shots ? 700 : 0);
        await look(page, 'stack-half');
      }
    }
  if (r.kind === 'walk') for (const id of r.order) await button(`Visit ${id}`).click();
  if (r.kind === 'race') await button(r.answer).click();
}

// A press that can't land should fail at once.
test.use({ actionTimeout: 6000 });

test('today’s mix can be played to the end, and a missed one comes back', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/games');
  await page.getByRole('link', { name: 'Start' }).click();
  await expect(page).toHaveURL(/games\/mix/);
  const day = await page.evaluate(() => new Intl.DateTimeFormat('en-CA').format(new Date()));
  const rounds = roundsFor('mix', seedFrom(`mix ${day}`));
  const next = page.getByRole('button', { name: 'Continue' });

  // The first one with a single answer is missed on purpose.
  const miss = rounds.findIndex((r) => r.kind === 'race' || r.kind === 'bug');
  for (const [i, r] of rounds.entries()) {
    if (shots) await page.waitForTimeout(900);
    await look(page, `${i}-${r.kind}`);
    if (i === miss && r.kind === 'race')
      await page
        .getByRole('button', { name: r.options.find((o) => o !== r.answer), exact: true })
        .click();
    else if (i === miss && r.kind === 'bug')
      await page.getByRole('button', { name: `Line ${r.bug.bug === 0 ? 2 : 1}:` }).click();
    else await solve(page, r);
    await expect(next).toBeVisible();
    if (shots) await page.waitForTimeout(900);
    await look(page, `${i}-${r.kind}-over`);
    await next.click();
  }
  await expect(page.getByText('This one got away. Once more.')).toBeVisible();
  await solve(page, rounds[miss] as Round);
  await next.click();

  // The results, then the streak, which takes its time, then a promise.
  await page.getByRole('button', { name: 'Collect points' }).click();
  await expect(page.getByRole('heading', { name: '1 day streak' })).toBeVisible();
  await next.click();
  await page.getByText('3 days', { exact: true }).click();
  await page.getByRole('button', { name: 'Commit to my goal' }).click();
  await expect(page.getByText('Finish the daily mix')).toBeVisible();
  await page.getByRole('link', { name: 'All little games' }).click();
  await expect(page.getByRole('link', { name: 'Play an extra one' })).toBeVisible();
  await page.getByRole('link', { name: '1 day in a row' }).click();
  await expect(page.getByText('Your goal: 3 days')).toBeVisible();
  await expect(page.getByText('Today is in. See you tomorrow.')).toBeVisible();
  expect(problems).toEqual([]);
});

test('finishing every quest opens the chest once, and the toy goes on the shelf', async ({
  page,
}) => {
  await page.goto('/games');
  // Everything but the last game, straight through the API.
  const play = (game: string, right: number) =>
    page.evaluate(
      async ([g, n]) =>
        (
          await fetch('/api/games', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ game: g, right: n, combo: n, ms: 60_000 }),
          })
        ).json(),
      [game, right] as const,
    );
  expect((await play('bug', 5)).toy).toBeUndefined();
  expect((await play('walk', 5)).grew).toBe(false);
  expect((await play('mix', 8)).toy).toBe(0);
  expect((await play('mix', 8)).toy).toBeUndefined();
  await page.reload();
  await page.getByRole('button', { name: 'Spin: Lucky coin' }).click();
  await expect(page.getByText('All done. New ones tomorrow.')).toBeVisible();
  // Nobody can send a score the game doesn't have.
  expect((await play('race', 20)).points).toBe(6 * 2 + 5);
  expect((await play('chess', 1)).error).toBeTruthy();
});
