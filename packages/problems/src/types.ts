import type { Rng } from './rng.ts';

/** Types that can cross into every supported language. */
export type WireType =
  'int' | 'bool' | 'string' | 'int[]' | 'string[]' | 'int[][]' | 'ListNode' | 'TreeNode';

export const LANGUAGES = ['python', 'javascript', 'cpp', 'java'] as const;
export type Language = (typeof LANGUAGES)[number];

export type Pattern =
  | 'Arrays and hashing'
  | 'Two pointers'
  | 'Sliding window'
  | 'Stack'
  | 'Binary search'
  | 'Linked list'
  | 'Trees'
  | 'Graphs'
  | 'Heaps'
  | 'Intervals'
  | 'Dynamic programming';

export type CompanySlug = 'amazon' | 'google' | 'meta' | 'microsoft';

export interface Signature {
  /** camelCase. Python gets the snake_case form. */
  name: string;
  params: { name: string; type: WireType }[];
  returns: WireType;
}

export interface Problem {
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  pattern: Pattern;
  companies: CompanySlug[];
  /** Markdown. Written for this project, never copied from another site. */
  statement: string;
  constraints: string[];
  signature: Signature;
  /** Shown on the page. "Run" uses only these. */
  samples: { input: unknown[]; note?: string }[];
  /** Hand-picked cases that catch common mistakes. */
  edges: unknown[][];
  /** A small random case. `size` is roughly the input length. */
  random: (rng: Rng, size: number) => unknown[];
  /** A worst-case input of length n, used for the time limit and the growth check. */
  scale: (n: number) => unknown[];
  /** Largest n the statement promises. */
  maxN: number;
  /** How time should grow with n: 1 is linear, 2 is quadratic. */
  targetGrowth: number;
  /** The trusted answer. Lists and trees are plain arrays here. */
  solve: (...args: never[]) => unknown;
  /** A slow, obviously correct answer. Tests compare it with `solve`. */
  brute: (...args: never[]) => unknown;
  /** For problems with more than one right answer. Default is exact equality. */
  check?: (input: unknown[], got: unknown, expected: unknown) => boolean;
  /** Three steps, from a nudge to the full idea. */
  hints: [string, string, string];
  /** Markdown editorial. */
  approach: string;
  complexity: { time: string; space: string };
}

/** What a browser is allowed to see. */
export type PublicProblem = Pick<
  Problem,
  | 'slug'
  | 'title'
  | 'difficulty'
  | 'pattern'
  | 'companies'
  | 'statement'
  | 'constraints'
  | 'signature'
> & { samples: { input: unknown[]; output: unknown; note?: string }[] };
