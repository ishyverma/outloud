import type { Rng } from './rng.ts';
import type { Pattern, Problem, ProblemDraft, Signature, WireType } from './types.ts';

interface Draft {
  title: string;
  level: Problem['difficulty'];
  pattern: Pattern;
  say: string;
  limits: string[];
  /** Such as `kthLoudest(levels: int[], k: int) -> int`. */
  sig: string;
  samples: [input: unknown[], note?: string][];
  edges: unknown[][];
  random: (r: Rng, n: number) => unknown[];
  scale: (n: number) => unknown[];
  maxN: number;
  /** Defaults to linear, or slightly above it when the best answer sorts. */
  growth?: number;
  solve: Problem['solve'];
  brute: Problem['brute'];
  check?: Problem['check'];
  hints: [string, string, string];
  approach: string;
  cost: [time: string, space: string];
}

export function parseSignature(text: string): Signature {
  const m = /^(\w+)\((.*)\) -> (\S+)$/.exec(text);
  if (!m) throw new Error(`Bad signature: ${text}`);
  const [, name, params, returns] = m as unknown as [string, string, string, string];
  return {
    name,
    params: params.split(', ').map((p) => {
      const [param, type] = p.split(': ') as [string, WireType];
      return { name: param, type };
    }),
    returns: returns as WireType,
  };
}

const slugify = (title: string) =>
  title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** A shorter way to write a problem. The slug comes from the title. */
export function problem(d: Draft): ProblemDraft {
  return {
    slug: slugify(d.title),
    title: d.title,
    difficulty: d.level,
    pattern: d.pattern,
    statement: d.say,
    constraints: d.limits,
    signature: parseSignature(d.sig),
    samples: d.samples.map(([input, note]) => ({ input, note })),
    edges: d.edges,
    random: d.random,
    scale: d.scale,
    maxN: d.maxN,
    targetGrowth: d.growth ?? (/^O\(\(?n.* log /.test(d.cost[0]) ? 1.15 : 1),
    solve: d.solve,
    brute: d.brute,
    check: d.check,
    hints: d.hints,
    approach: d.approach,
    complexity: { time: d.cost[0], space: d.cost[1] },
  };
}
