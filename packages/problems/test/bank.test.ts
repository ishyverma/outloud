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
} from '../src/index.ts';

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
    expect(growthInputs(p).length).toBeGreaterThanOrEqual(5);
  });

  it('keeps answers out of what the browser receives', () => {
    const shown = JSON.stringify(toPublic(p));
    for (const secret of [...p.hints, p.approach]) expect(shown).not.toContain(secret);
  });

  it('has starter code in every language', () => {
    for (const l of LANGUAGES) expect(starterCode(p.signature, l).length).toBeGreaterThan(20);
  });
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
});
