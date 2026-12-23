import { describe, expect, it } from 'vitest';
import { advance, type Body, quat, type World } from '../lib/gl/pit';

const ball = (x: number, y: number, r = 25): Body => ({
  x,
  y,
  r,
  vx: 0,
  vy: 0,
  home: { x, y },
  q: quat(1, 2, 0.5),
  w: [3, -5, 2],
  rest: quat(0.1, 0.4, 0),
  wait: 0,
});
const run = (bodies: Body[], world: World, seconds: number) => {
  let moving = true;
  for (let t = 0; t < seconds; t += 1 / 60) moving = advance(bodies, world, undefined, 1 / 60, t);
  return moving;
};

describe('a pile of toys', () => {
  const pip = { x: 400, y: 220, r: 90 };
  const world: World = { w: 700, h: 600, floor: 600, solids: [pip], ledge: { x: 200, y: 300 } };
  const drop = () =>
    Array.from({ length: 12 }, (_, i) => ball(60 + i * 55, -60 - i * 40, 20 + (i % 4) * 6));

  it('comes to rest, so the page can stop drawing', () => {
    expect(run(drop(), world, 9)).toBe(false);
  });

  it('ends up on something, and not inside anything', () => {
    const toys = drop();
    run(toys, world, 9);
    for (const [i, a] of toys.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(a.r - 1);
      expect(a.x).toBeLessThanOrEqual(world.w - a.r + 1);
      expect(a.y).toBeLessThanOrEqual(600 - a.r + 1);
      // Over the window it lies on the window, not in it.
      if (a.x > 200 + a.r) expect(a.y).toBeLessThanOrEqual(300 - a.r + 2);
      expect(Math.hypot(a.x - pip.x, a.y - pip.y)).toBeGreaterThan(a.r + pip.r - 3);
      for (const b of toys.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((a.r + b.r) * 0.9);
      expect(Math.hypot(...a.q)).toBeCloseTo(1, 5);
    }
  });

  it('faces you again once it has stopped', () => {
    const toys = drop();
    run(toys, world, 9);
    for (const b of toys) {
      const same = Math.abs(b.q.reduce((s, v, i) => s + v * (b.rest[i] as number), 0));
      expect(same).toBeGreaterThan(0.9);
    }
  });

  it('survives a hard throw and a long pause', () => {
    const toys = drop();
    (toys[0] as Body).vx = 9000;
    (toys[1] as Body).vy = -9000;
    advance(toys, world, undefined, 5, 0);
    run(toys, world, 6);
    for (const b of toys) expect(Number.isFinite(b.x + b.y + b.w[0] + b.q[3])).toBe(true);
  });
});

it('brings floating toys back home', () => {
  const b = ball(300, 200);
  b.x = 40;
  b.vy = -900;
  run([b], { w: 700, h: 500, solids: [] }, 4);
  expect(Math.hypot(b.x - 300, b.y - 200)).toBeLessThan(12);
});
