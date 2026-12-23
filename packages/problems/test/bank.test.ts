import { describe, expect, it } from 'vitest';
import {
  COMPANIES,
  type CompanySlug,
  fullTests,
  growthInputs,
  isCorrect,
  LANGUAGES,
  PROBLEMS,
  Rng,
  starterCode,
  toPublic,
  type WireType,
} from '../src/index.ts';

const isInt = (x: unknown) => Number.isInteger(x) && Math.abs(x as number) <= 2 ** 31;
const all = (x: unknown, ok: (y: unknown) => boolean) => Array.isArray(x) && x.every(ok);
function fits(type: WireType, x: unknown): boolean {
  switch (type) {
    case 'int':
      return isInt(x) && x !== 2 ** 31;
    case 'bool':
      return typeof x === 'boolean';
    case 'string':
      return typeof x === 'string';
    case 'int[]':
    case 'ListNode':
      return all(x, isInt);
    case 'string[]':
      return all(x, (s) => typeof s === 'string');
    case 'int[][]':
      return all(x, (row) => all(row, isInt));
    case 'TreeNode':
      return all(x, (v) => v === null || isInt(v)) && (x as unknown[]).at(-1) !== null;
  }
}

describe.each(PROBLEMS.map((p) => [p.slug, p] as const))('%s', (_, p) => {
  it('agrees with a brute-force solution on random cases', () => {
    const rng = new Rng(20260101);
    const inputs = [...p.samples.map((s) => s.input), ...p.edges];
    for (let i = 0; i < 400; i++) inputs.push(p.random(rng, i % 9));
    for (const input of inputs) {
      const expected = p.brute(...(structuredClone(input) as never[]));
      const got = p.solve(...(structuredClone(input) as never[]));
      expect(isCorrect(p, input, got, expected), JSON.stringify({ input, got, expected })).toBe(
        true,
      );
    }
  });

  it('has inputs that match its signature', () => {
    for (const t of fullTests(p)) expect(t.input).toHaveLength(p.signature.params.length);
    if (p.maxN >= 256) expect(growthInputs(p).length).toBeGreaterThanOrEqual(5);
  });

  it('only uses values that every language can hold', () => {
    for (const t of fullTests(p)) {
      p.signature.params.forEach((x, i) => {
        expect(
          fits(x.type, t.input[i]),
          `${x.name} in ${JSON.stringify(t.input).slice(0, 200)}`,
        ).toBe(true);
      });
      expect(fits(p.signature.returns, t.expected), JSON.stringify(t.expected)?.slice(0, 200)).toBe(
        true,
      );
    }
  });

  it('has a reference solution that is quick on the largest input', () => {
    const input = p.scale(p.maxN) as never[];
    const start = performance.now();
    p.solve(...input);
    expect(performance.now() - start).toBeLessThan(900);
  });

  it('keeps answers out of what the browser receives', () => {
    const shown = JSON.stringify(toPublic(p));
    for (const secret of [...p.hints, p.approach]) expect(shown).not.toContain(secret);
  });

  it('has starter code in every language', () => {
    for (const l of LANGUAGES) expect(starterCode(p.signature, l).length).toBeGreaterThan(20);
  });
});

it('names a real classic for every problem', () => {
  for (const p of PROBLEMS) {
    expect(p.classic.number).toBeGreaterThan(0);
    expect(p.companies.length).toBeGreaterThan(0);
    expect(new Set(p.companies).size).toBe(p.companies.length);
    expect(p.companies).not.toContain(undefined);
    expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

it('has unique slugs', () => {
  expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(PROBLEMS.length);
});

it('has enough problems for every company track', () => {
  for (const slug of Object.keys(COMPANIES) as CompanySlug[]) {
    expect(PROBLEMS.filter((p) => p.companies.includes(slug)).length).toBeGreaterThanOrEqual(6);
  }
});

it('rejects malformed answers instead of throwing', () => {
  for (const p of PROBLEMS) {
    const [t] = fullTests(p);
    if (!t) throw new Error('no tests');
    for (const junk of [undefined, null, {}, 'x', [null], [{}, {}], Number.NaN]) {
      expect(isCorrect(p, t.input, junk, t.expected)).toBe(false);
    }
  }
}, 30_000);
