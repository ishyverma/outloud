import { Rng, seedFrom } from './rng.ts';
import type { Problem } from './types.ts';

export interface TestCase {
  input: unknown[];
  expected: unknown;
  kind: 'sample' | 'edge' | 'random' | 'stress';
}

const solveFresh = (p: Problem, input: unknown[]) =>
  p.solve(...(structuredClone(input) as never[]));

export function sampleTests(p: Problem): TestCase[] {
  return p.samples.map(({ input }) => ({ input, expected: solveFresh(p, input), kind: 'sample' }));
}

/**
 * Samples first, then every other case from smallest to largest. A wrong
 * solution therefore fails on the smallest case that breaks it, which is the
 * easiest one to reason about.
 */
export function fullTests(p: Problem): TestCase[] {
  const rng = new Rng(seedFrom(p.slug));
  const cases: TestCase[] = p.edges.map((input) => ({ input, expected: null, kind: 'edge' }));
  for (let i = 0; i < 40; i++) {
    cases.push({ input: p.random(rng, 1 + (i % 12)), expected: null, kind: 'random' });
  }
  for (const size of [40, 80, 160]) {
    cases.push({ input: p.random(rng, size), expected: null, kind: 'random' });
  }
  const sized = cases
    .map((c) => ({ c, key: JSON.stringify(c.input) }))
    .filter(({ key }, i, all) => all.findIndex((o) => o.key === key) === i)
    .sort((a, b) => a.key.length - b.key.length)
    .map(({ c }) => c);
  sized.push({ input: p.scale(p.maxN), expected: null, kind: 'stress' });
  for (const c of sized) c.expected = solveFresh(p, c.input);
  return [...sampleTests(p), ...sized];
}

/** Doubling sizes up to the promised limit, for measuring how time grows. */
export function growthInputs(p: Problem): { n: number; input: unknown[] }[] {
  const sizes: number[] = [];
  for (let n = p.maxN; n >= 16 && sizes.length < 8; n = Math.floor(n / 2)) sizes.unshift(n);
  return sizes.map((n) => ({ n, input: p.scale(n) }));
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((x, i) => deepEqual(x, b[i]));
}

/** `got` comes from untrusted code, so a checker that throws on it means "wrong". */
export function isCorrect(p: Problem, input: unknown[], got: unknown, expected: unknown): boolean {
  try {
    return p.check ? p.check(input, got, expected) : deepEqual(got, expected);
  } catch {
    return false;
  }
}
