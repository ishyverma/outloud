import { expect, it } from 'vitest';
import { fitGrowth } from '../src/growth.ts';

const points = (k: number, scale: number) =>
  [1000, 2000, 4000, 8000, 16_000].map((n) => ({ n, ms: scale * n ** k }));

it('recognises linear and quadratic growth', () => {
  expect(fitGrowth(points(1, 0.001), 1)).toMatchObject({ exponent: 1, asExpected: true });
  expect(fitGrowth(points(2, 0.000001), 1)).toMatchObject({ exponent: 2, asExpected: false });
  expect(fitGrowth(points(2, 0.000001), 2)).toMatchObject({ asExpected: true });
});

it('says nothing when the program is too fast to measure', () => {
  expect(fitGrowth(points(1, 0.0000001), 1)).toBeUndefined();
});
