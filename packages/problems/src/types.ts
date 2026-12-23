import type { Rng } from './rng.ts';

/** Types that can cross into every supported language. */
export type WireType =
  'int' | 'bool' | 'string' | 'int[]' | 'string[]' | 'int[][]' | 'ListNode' | 'TreeNode';

export const LANGUAGES = ['python', 'javascript', 'cpp', 'java'] as const;
export type Language = (typeof LANGUAGES)[number];

/** In a sensible order to learn them. */
export const PATTERNS = [
  'Arrays and hashing',
  'Strings',
  'Two pointers',
  'Sliding window',
  'Stack',
  'Binary search',
  'Linked list',
  'Trees',
  'Heaps',
  'Intervals',
  'Greedy',
  'Matrix',
  'Graphs',
  'Backtracking',
  'Dynamic programming',
  'Tries',
  'Math and bits',
] as const;
export type Pattern = (typeof PATTERNS)[number];

/** Companies with a mock interview. */
export type CompanySlug = 'amazon' | 'google' | 'meta' | 'microsoft';

/** Companies a problem can be tagged with. */
export const COMPANY_NAMES = {
  amazon: 'Amazon',
  google: 'Google',
  meta: 'Meta',
  microsoft: 'Microsoft',
  apple: 'Apple',
  bloomberg: 'Bloomberg',
  uber: 'Uber',
  adobe: 'Adobe',
  goldman: 'Goldman Sachs',
  linkedin: 'LinkedIn',
} as const;
export type Company = keyof typeof COMPANY_NAMES;

/** Free, public lists of the questions that come up again and again. */
export const SHEET_NAMES = { blind75: 'Blind 75', neetcode150: 'NeetCode 150' } as const;
export type Sheet = keyof typeof SHEET_NAMES;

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
  /** The famous question that trains the same idea. */
  classic: { number: number; title: string };
  /** Where candidates have often reported that classic. See classics.ts. */
  companies: Company[];
  sheets: Sheet[];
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

/** A problem as the bank files write it. The rest comes from classics.ts. */
export type ProblemDraft = Omit<Problem, 'classic' | 'companies' | 'sheets'>;

/** What a browser is allowed to see. */
export type PublicProblem = Pick<
  Problem,
  | 'slug'
  | 'title'
  | 'difficulty'
  | 'pattern'
  | 'classic'
  | 'companies'
  | 'sheets'
  | 'statement'
  | 'constraints'
  | 'signature'
> & { samples: { input: unknown[]; output: unknown; note?: string }[] };
