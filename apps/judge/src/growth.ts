import type { Growth } from '@outloud/problems';

/** Below this, timer noise and start-up cost hide the trend. */
const NOISE_MS = 0.4;

/**
 * Fits time ≈ n^k with a least-squares line through (log n, log ms). Returns
 * nothing when there is too little signal, since a guess is worse than silence.
 */
export function fitGrowth(points: { n: number; ms: number }[], target: number): Growth | undefined {
  const clear = points.filter((p) => p.ms >= NOISE_MS).slice(-5);
  if (clear.length < 3) return undefined;
  const xs = clear.map((p) => Math.log(p.n));
  const ys = clear.map((p) => Math.log(p.ms));
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const [mx, my] = [mean(xs), mean(ys)];
  const top = xs.reduce((s, x, i) => s + (x - mx) * ((ys[i] as number) - my), 0);
  const bottom = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const exponent = Math.round((top / bottom) * 100) / 100;
  return { points: clear, exponent, target, asExpected: exponent <= target + 0.5 };
}
