// Records the site itself for the launch film, by stepping the page's own clock, so
// every picture is exact however slow the computer is.
//   node apps/web/film/launch/clips.mjs <folder> path|code|games|end
// Run each part once. SITE has to run on a database filled by seed.mjs, never your own.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { ME } from './seed.mjs';

const [folder, part] = process.argv.slice(2);
const site = process.env.SITE ?? 'http://127.0.0.1:3101';
const root = path.join(import.meta.dirname, '../../../..');
// The right answers come from the same code that asks the questions.
const { outputFiles } = await build({
  stdin: {
    contents: `export { roundsFor } from './apps/web/lib/arcade/rounds';
      export { seedFrom } from './packages/problems/src/rng';`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  tsconfig: path.join(root, 'apps/web/tsconfig.json'),
});
const { roundsFor, seedFrom } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`
);
const scale = 2;
const FPS = 30;
const dir = `${path.resolve(folder)}/`;
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'],
});
const c = await b.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: scale,
  colorScheme: 'light',
  timezoneId: 'Asia/Kolkata',
});
await c.addCookies([
  { name: 'outloud_guest', value: ME, domain: '127.0.0.1', path: '/' },
  { name: 'tz', value: 'Asia/Kolkata', domain: '127.0.0.1', path: '/' },
]);
const p = await c.newPage();
p.on('pageerror', (e) => console.log(part, 'ERR', e.message));
await p.addInitScript(() => {
  let on = false;
  let now = 0;
  const real = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  const caf = window.cancelAnimationFrame.bind(window);
  const q = new Map();
  let id = 1e6;
  performance.now = () => (on ? now : real());
  window.requestAnimationFrame = (f) => {
    if (!on) return raf(f);
    q.set(++id, f);
    return id;
  };
  window.cancelAnimationFrame = (i) => q.delete(i) || caf(i);
  const st = window.setTimeout.bind(window);
  const ct = window.clearTimeout.bind(window);
  let ts = [];
  window.setTimeout = (f, ms = 0, ...a) => {
    if (!on || typeof f !== 'function') return st(f, ms, ...a);
    ts.push({ at: now + ms, f, a, id: ++id });
    return id;
  };
  window.clearTimeout = (i) => {
    const n = ts.length;
    ts = ts.filter((t) => t.id !== i);
    if (ts.length === n) ct(i);
  };
  const born = new WeakMap();
  window.__freeze = () => {
    now = real();
    on = true;
  };
  window.__step = async (ms) => {
    now += ms;
    for (const t of ts.filter((t) => t.at <= now)) {
      ts = ts.filter((x) => x !== t);
      t.f(...t.a);
    }
    const r = [...q.values()];
    q.clear();
    for (const f of r) f(now);
    await new Promise((r) => st(r, 0));
    await new Promise((r) => st(r, 0));
    for (const a of document.getAnimations()) {
      if (!born.has(a)) {
        born.set(a, now);
        a.pause();
      }
      const d = now - born.get(a);
      const e = a.effect.getComputedTiming().endTime;
      if (e !== Infinity && d >= e) a.finish();
      else a.currentTime = d;
    }
  };
});

let clip = '',
  n = 0;
const start = (name) => {
  clip = name;
  n = 0;
  fs.mkdirSync(dir + name, { recursive: true });
};
const step = async (count = 1, shoot = true) => {
  for (let i = 0; i < count; i++) {
    await p.evaluate((ms) => window.__step(ms), 1000 / FPS);
    if (shoot)
      await p.screenshot({
        path: `${dir}${clip}/${String(n++).padStart(3, '0')}.jpg`,
        type: 'jpeg',
        quality: 93,
      });
  }
};
const skip = (s) => step(Math.round(s * FPS), false);
const press = (name) =>
  p
    .evaluate((name) => {
      const all = [...document.querySelectorAll('button,a')].filter((e) => !e.disabled);
      const el = name.startsWith('[')
        ? document.querySelector(name)
        : (all.find((e) => (e.getAttribute('aria-label') ?? e.textContent).trim() === name) ??
          all.find((e) => (e.getAttribute('aria-label') ?? '').startsWith(name)));
      if (!el) return `MISSING ${name}`;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el.click();
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    }, name)
    .then((r) => r && console.log(part, r));
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

const moves = (r) => {
  if (r.kind === 'match') return r.pairs.flat();
  if (r.kind === 'bug') return [`Line ${r.bug.bug + 1}:`];
  if (r.kind === 'order')
    return [...r.program.lines.keys()].map((i) => `[data-tile="${i}"]`).concat('Run it');
  if (r.kind === 'find') {
    const out = [];
    let [lo, hi] = [0, r.cards.length - 1];
    for (;;) {
      const m = (lo + hi) >> 1;
      out.push(`Card ${m + 1}`);
      if (r.cards[m] === r.target) return out;
      if (r.cards[m] < r.target) lo = m + 1;
      else hi = m - 1;
    }
  }
  if (r.kind === 'stack')
    return r.moves.map((m) => ({ push: 'Push it', pop: 'Pop the top', broken: "Doesn't fit" })[m]);
  if (r.kind === 'walk') return r.order.map((id) => `Visit ${id}`);
  return [r.answer];
};
if (part === 'games' || part === 'end') {
  const week = Array.from({ length: 7 }, (_, i) => ({
    day: `2026-12-${18 + i}`,
    active: true,
    saved: false,
  }));
  const q = (a) =>
    [
      ['mix', 'Finish the daily mix', 1],
      ['combo', 'Get 5 right in a row', 5],
      ['points', 'Earn 30 points in little games', 30],
    ].map(([id, name, g]) => ({ id, name, goal: g, at: a ? g : 0 }));
  await p.route('**/api/games', (r) =>
    r.fulfill({
      json: {
        points: 21,
        streak: 7,
        grew: true,
        shields: 2,
        week,
        quests: q(1),
        before: q(0),
        goal: 14,
        toy: 0,
      },
    }),
  );
  await p.goto(`${site}/games/mix`);
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.__freeze());
  const rounds = roundsFor('mix', seedFrom(`mix ${day}`));
  console.log(rounds.map((r) => r.kind).join(' '));
  for (const [i, r] of rounds.entries()) {
    const film = part === 'games';
    if (film) start(`game${i}-${r.kind}`);
    await step(film ? 14 : 20, film);
    const list = moves(r);
    for (const m of list) {
      await press(m);
      await step(film ? (list.length > 3 ? 5 : 8) : list.length > 3 ? 12 : 8, film);
    }
    await step(film ? 34 : 40, film);
    await press('Continue');
    await skip(0.7);
  }
  if (part === 'end') {
    await p.waitForTimeout(300);
    start('score');
    await step(75);
    await press('Collect points');
    start('streak');
    await step(150);
    await press('Continue');
    start('quests');
    await step(66);
    await press('Continue');
    start('chest');
    await step(28);
    await press('Open the chest');
    await step(100);
  }
}
if (part === 'path') {
  await p.goto(`${site}/learn`);
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.scrollTo(0, 0);
    window.__freeze();
  });
  const max = 1500;
  start('path');
  for (let i = 0; i < 135; i++) {
    const t = i / 134;
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), e * max);
    await step(1);
  }
}
if (part === 'code') {
  const src = `def spend_gift_card(prices, budget):
    seen = {}
    for i, p in enumerate(prices):
        if budget - p in seen:
            return [seen[budget - p], i]
        seen[p] = i
    return []`;
  await p.route('**/api/submissions', (r) =>
    r.fulfill({ status: 202, json: { id: '22222222-2222-4222-8222-222222222222' } }),
  );
  await p.route('**/api/submissions/*', (r) =>
    r.fulfill({
      json: {
        status: 'done',
        verdict: {
          status: 'accepted',
          passed: 51,
          total: 51,
          runtimeMs: 36.3,
          growth: {
            points: [
              { n: 1000, ms: 0.5 },
              { n: 4000, ms: 2 },
              { n: 16000, ms: 8 },
              { n: 64000, ms: 33 },
            ],
            exponent: 1.01,
            target: 1,
            asExpected: true,
          },
        },
      },
    }),
  );
  await p.route('**/api/tutor', (r) => r.fulfill({ status: 204 }));
  await p.goto(`${site}/problems/spend-the-gift-card`);
  await p.locator('.cm-content').waitFor({ state: 'attached' });
  await p
    .getByRole('button', { name: 'Code', exact: true })
    .or(p.getByRole('tab', { name: 'Code', exact: true }))
    .first()
    .click();
  await p.waitForTimeout(600);
  await p.locator('.cm-content').fill('');
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__freeze());
  start('code');
  await step(4);
  for (let i = 0; i < src.length; i += 4) {
    await p.evaluate(
      (x) => {
        const v =
          document.querySelector('.cm-content').cmTile?.view ??
          document.querySelector('.cm-content').cmView?.view;
        const at = v.state.doc.length;
        v.dispatch({ changes: { from: at, insert: x }, selection: { anchor: at + x.length } });
      },
      src.slice(i, i + 4),
    );
    await step(1);
  }
  await step(6);
  await press('Submit');
  await step(4);
  await p.waitForTimeout(300);
  await step(130);
}
await b.close();
console.log(part, 'done');
