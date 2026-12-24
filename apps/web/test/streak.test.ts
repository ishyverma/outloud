import { describe, expect, it } from 'vitest';
import { CALM, flame } from '../lib/flame';
import { BEATS, flameAt, sparksAt, trailAt } from '../lib/streak-story';
import { BIG_DAYS, goalsFrom, monthOf } from '../lib/wins';

const times = Array.from({ length: 300 }, (_, i) => i / 60);

describe('the streak moment', () => {
  it('can be drawn at any time, on small days and big ones', () => {
    for (const big of [false, true])
      for (const t of [...times, 60, 3600]) {
        const all = JSON.stringify([
          flame(flameAt(t, big).shape),
          flameAt(t, big),
          trailAt(t, big),
          sparksAt(t, big),
        ]);
        expect(all).not.toMatch(/NaN|Infinity|null/);
        // The page only has this many to draw them with.
        expect(sparksAt(t, big).length).toBeLessThanOrEqual(big ? 60 : 48);
      }
  });

  it('is cold at first, leaps, lands and stays lit', () => {
    expect(flameAt(0.2, false)).toMatchObject({ lit: 0, y: 0 });
    expect(flameAt((BEATS.leap + BEATS.land) / 2, false).y).toBeGreaterThan(150);
    expect(flameAt(BEATS.land, false)).toMatchObject({ lit: 1, y: 0 });
    const end = flameAt(6, false).shape;
    expect(end.tall).toBeCloseTo(1, 1);
    expect(end.melt).toBe(0);
  });

  it('never jumps from one frame to the next while it is on the ground', () => {
    const still = times.filter((t) => t > BEATS.settle);
    for (const t of still) {
      const [a, b] = [flameAt(t, false).shape, flameAt(t + 1 / 60, false).shape];
      expect(Math.abs(a.tall - b.tall)).toBeLessThan(0.16);
      expect(Math.abs(a.wide - b.wide)).toBeLessThan(0.12);
    }
  });

  it('keeps its beats in order', () => {
    const at = Object.values(BEATS);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

it('gives the same flame for the same moment, and another for the next', () => {
  expect(flame({ ...CALM, wild: 0.4, time: 2 })).toEqual(flame({ ...CALM, wild: 0.4, time: 2 }));
  expect(flame({ ...CALM, wild: 0.4, time: 2 }).outer).not.toBe(
    flame({ ...CALM, wild: 0.4, time: 2.1 }).outer,
  );
});

describe('the month', () => {
  it('starts on the right weekday and has every day once', () => {
    const { weeks, before, after } = monthOf('2026-12', new Set(['2026-12-03']), new Set());
    // 1 December 2026 is a Tuesday.
    expect(weeks[0]?.map((d) => d?.day.slice(8))).toEqual([
      undefined,
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.flat().filter((d) => d?.on)).toHaveLength(1);
    expect([before, after]).toEqual(['2026-11', '2027-01']);
  });
  it('knows leap years, and months that begin on a Monday', () => {
    expect(monthOf('2028-02', new Set(), new Set()).weeks.flat().filter(Boolean)).toHaveLength(29);
    const june = monthOf('2026-06', new Set(), new Set());
    expect(june.weeks[0]?.[0]?.day).toBe('2026-06-01');
  });
});

it('only offers goals that are still ahead', () => {
  expect(goalsFrom(1).map((g) => g.days)).toEqual([3, 7, 14]);
  expect(goalsFrom(7).map((g) => g.days)).toEqual([14, 30, 50]);
  for (const d of [0, 6, 99, 400, 999])
    for (const g of goalsFrom(d)) expect(g.days).toBeGreaterThan(d);
  expect(goalsFrom(Math.max(...BIG_DAYS))).toEqual([]);
});
