import { describe, expect, it } from 'vitest';
import { AT, LENGTH, LINES } from '../film/timeline.mjs';
import { FACES, type Mood } from '../lib/moods';
import { pose, STILL } from '../lib/pip';

describe('Pip', () => {
  it.each(Object.keys(FACES) as Mood[])(
    'can be drawn when %s, whatever else is going on',
    (mood) => {
      for (const extra of [
        STILL,
        { ...STILL, blink: 0.02, talk: 1, hop: 0.13, squash: -0.2, wave: 0.24, breathe: 1 },
      ]) {
        const drawn = JSON.stringify(pose(FACES[mood], extra));
        expect(drawn).not.toMatch(/NaN|Infinity|null|undefined/);
      }
    },
  );

  it('opens its mouth wider the louder it talks', () => {
    const depth = (talk: number) =>
      Number(pose(FACES.calm, { ...STILL, talk }).tongue.match(/translate\(0 ([\d.]+)/)?.[1]);
    expect(depth(1)).toBeGreaterThan(depth(0.3));
  });
});

describe('the film', () => {
  it('says and shows everything in order, before it ends', () => {
    const lines = LINES.map(([, at]) => at as number);
    const shots = Object.values(AT);
    for (const times of [lines, shots]) {
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(Math.max(...times)).toBeLessThan(LENGTH - 2);
    }
  });
});
