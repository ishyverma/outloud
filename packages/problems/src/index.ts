import * as arrays from './bank/arrays.ts';
import * as dp from './bank/dp.ts';
import * as graphs from './bank/graphs.ts';
import * as nodes from './bank/nodes.ts';
import * as searching from './bank/searching.ts';
import * as windows from './bank/windows.ts';
import type { Problem, PublicProblem } from './types.ts';

export * from './companies.ts';
export { Rng, seedFrom } from './rng.ts';
export * from './starter.ts';
export * from './tests.ts';
export * from './types.ts';
export * from './verdict.ts';

const level = { Easy: 0, Medium: 1, Hard: 2 };

export const PROBLEMS: Problem[] = [arrays, windows, searching, nodes, graphs, dp]
  .flatMap((group) => Object.values(group) as Problem[])
  .sort((a, b) => level[a.difficulty] - level[b.difficulty] || a.title.localeCompare(b.title));

const bySlug = new Map(PROBLEMS.map((p) => [p.slug, p]));
export const getProblem = (slug: string): Problem | undefined => bySlug.get(slug);

/** Leaves out hints, the approach, the reference solution and the hidden tests. */
export function toPublic(p: Problem): PublicProblem {
  return {
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    pattern: p.pattern,
    companies: p.companies,
    statement: p.statement,
    constraints: p.constraints,
    signature: p.signature,
    samples: p.samples.map((s) => ({
      ...s,
      output: p.solve(...(structuredClone(s.input) as never[])),
    })),
  };
}
