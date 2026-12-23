import { type Pattern, PROBLEMS, Rng } from '@outloud/problems';

/** Only patterns that name a way of thinking. "Strings" would be given away by the question. */
const ASKED: Pattern[] = [
  'Two pointers',
  'Sliding window',
  'Stack',
  'Binary search',
  'Heaps',
  'Intervals',
  'Greedy',
  'Graphs',
  'Backtracking',
  'Dynamic programming',
  'Tries',
];
/** Pairs that can both be fair answers to one problem, so they never meet as options. */
const CLOSE: [Pattern, Pattern][] = [
  ['Two pointers', 'Sliding window'],
  ['Two pointers', 'Binary search'],
  ['Two pointers', 'Greedy'],
  ['Two pointers', 'Stack'],
  ['Stack', 'Greedy'],
  ['Binary search', 'Greedy'],
  ['Binary search', 'Heaps'],
  ['Binary search', 'Dynamic programming'],
  ['Heaps', 'Greedy'],
  ['Heaps', 'Intervals'],
  ['Heaps', 'Sliding window'],
  ['Heaps', 'Graphs'],
  ['Intervals', 'Greedy'],
  ['Greedy', 'Dynamic programming'],
  ['Graphs', 'Backtracking'],
  ['Graphs', 'Dynamic programming'],
  ['Backtracking', 'Dynamic programming'],
  ['Backtracking', 'Tries'],
  ['Sliding window', 'Dynamic programming'],
];
export const optionsFor = (answer: Pattern) =>
  ASKED.filter((p) => p !== answer && !CLOSE.some((c) => c.includes(p) && c.includes(answer)));

export interface Round {
  slug: string;
  title: string;
  statement: string;
  answer: Pattern;
  options: Pattern[];
  /** The first hint, shown afterwards to explain the answer. */
  why: string;
}
/** What a player sees before answering. */
export type Question = Pick<Round, 'statement' | 'options'>;
export const ask = (r: Round): Question => ({ statement: r.statement, options: r.options });

/**
 * The same questions for the same seed, so two players in a duel see one list
 * and the server can mark answers without storing it.
 */
export function newRounds(count = 5, seed = Math.floor(Math.random() * 2 ** 31)): Round[] {
  const rng = new Rng(seed);
  const used = new Set<string>();
  const out: Round[] = [];
  let last: Pattern | undefined;
  while (out.length < count) {
    // Never the same pattern twice in a row, so a lucky streak can't come from repeating.
    const answer = rng.shuffle(ASKED.filter((p) => p !== last))[0] as Pattern;
    const pool = PROBLEMS.filter((p) => p.pattern === answer && !used.has(p.slug));
    if (!pool.length) used.clear();
    const p = (pool.length ? pool : PROBLEMS.filter((x) => x.pattern === answer))[
      rng.int(0, Math.max(0, pool.length - 1))
    ] as (typeof PROBLEMS)[number];
    used.add(p.slug);
    last = answer;
    out.push({
      slug: p.slug,
      title: p.title,
      statement: p.statement,
      answer,
      options: rng.shuffle([answer, ...rng.shuffle(optionsFor(answer)).slice(0, 3)]),
      why: p.hints[0],
    });
  }
  return out;
}
