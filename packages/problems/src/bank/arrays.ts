import type { Problem } from '../types.ts';

export const pairForBudget: Problem = {
  slug: 'spend-the-gift-card',
  title: 'Spend the gift card',
  difficulty: 'Easy',
  pattern: 'Arrays and hashing',
  companies: ['amazon', 'google', 'meta', 'microsoft'],
  statement: `A gift card holds exactly \`budget\` rupees and must be emptied in one purchase of **two different items**. \`prices[i]\` is the price of item \`i\`.

Return the indices of two items whose prices add up to \`budget\`. If several pairs work, any one is accepted, in either order. If none works, return an empty list.`,
  constraints: [
    '2 ≤ prices.length ≤ 200,000',
    '−1,000,000 ≤ prices[i] ≤ 1,000,000 (negative prices are refunds)',
  ],
  signature: {
    name: 'spendGiftCard',
    params: [
      { name: 'prices', type: 'int[]' },
      { name: 'budget', type: 'int' },
    ],
    returns: 'int[]',
  },
  samples: [
    {
      input: [[40, 15, 60, 35], 75],
      note: '40 + 35 = 75, at indices 0 and 3. 15 + 60 also works, so [1, 2] is accepted too.',
    },
    { input: [[10, 20, 30], 100], note: 'No two items reach 100.' },
  ],
  edges: [
    [[5, 5], 10],
    [[5, 1], 10],
    [[-3, 4, 3], 0],
    [[0, 0], 0],
    [[1, 2], 2],
  ],
  random: (r, n) => [r.ints(Math.max(2, n), -9, 9), r.int(-12, 12)],
  scale: (n) => [Array.from({ length: Math.max(2, n) }, (_, i) => i * 2), 2 * n + 1],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (prices: number[], budget: number) => {
    const seen = new Map<number, number>();
    for (const [i, p] of prices.entries()) {
      const j = seen.get(budget - p);
      if (j !== undefined) return [j, i];
      seen.set(p, i);
    }
    return [];
  },
  brute: (prices: number[], budget: number) => {
    for (let i = 0; i < prices.length; i++)
      for (let j = i + 1; j < prices.length; j++)
        if ((prices[i] as number) + (prices[j] as number) === budget) return [i, j];
    return [];
  },
  check: ([prices, budget], got, expected) => {
    if (!Array.isArray(got)) return false;
    if ((expected as number[]).length === 0) return got.length === 0;
    const p = prices as number[];
    const [i, j] = got as number[];
    if (got.length !== 2 || i === j) return false;
    const a = p[i as number];
    const b = p[j as number];
    return a !== undefined && b !== undefined && a + b === budget;
  },
  hints: [
    'Stand on one item. What exact price would its partner need to have?',
    'You are searching the earlier items for one exact number. Which structure answers "have I seen this?" without a scan?',
    'Walk once. For each price, look up `budget - price` in a map of price to index, then add the current price to the map.',
  ],
  approach: `Checking every pair works but repeats the same search. For a price \`p\` the partner is fixed: \`budget - p\`. Keep a hash map from each price you have passed to its index, and ask it for the partner before inserting the current price.

**Look up first, insert second.** The other order lets an item pair with itself when \`p * 2 == budget\`.`,
  complexity: { time: 'O(n)', space: 'O(n)' },
};

export const everyoneElse: Problem = {
  slug: 'everyone-but-me',
  title: 'Everyone but me',
  difficulty: 'Medium',
  pattern: 'Arrays and hashing',
  companies: ['amazon', 'meta', 'microsoft'],
  statement: `Each machine on a line multiplies throughput by \`factors[i]\`. For planned maintenance, you need to know the line's total multiplier with each machine removed.

Return a list where position \`i\` holds the product of every factor **except** \`factors[i]\`. Do it **without division**, because a factor can be zero.`,
  constraints: [
    '2 ≤ factors.length ≤ 200,000',
    '−30 ≤ factors[i] ≤ 30',
    'Every answer fits in a 32-bit integer',
  ],
  signature: {
    name: 'everyoneButMe',
    params: [{ name: 'factors', type: 'int[]' }],
    returns: 'int[]',
  },
  samples: [
    { input: [[2, 3, 4]], note: '3×4, 2×4 and 2×3.' },
    { input: [[5, 0, 2]], note: 'Only the position holding the zero keeps a non-zero product.' },
  ],
  edges: [[[0, 0]], [[1, 1]], [[-1, 4]], [[0, 7, 0]]],
  random: (r, n) => [r.ints(Math.min(9, Math.max(2, n)), -4, 4)],
  scale: (n) => [Array.from({ length: Math.max(2, n) }, (_, i) => (i % 2 ? 1 : -1))],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (f: number[]) => {
    const out = new Array<number>(f.length).fill(1);
    for (let i = 1; i < f.length; i++) out[i] = (out[i - 1] as number) * (f[i - 1] as number);
    let right = 1;
    for (let i = f.length - 1; i >= 0; i--) {
      out[i] = (out[i] as number) * right + 0;
      right *= f[i] as number;
    }
    return out.map((x) => (x === 0 ? 0 : x));
  },
  brute: (f: number[]) =>
    f.map((_, i) => {
      const p = f.reduce((acc, x, j) => (i === j ? acc : acc * x), 1);
      return p === 0 ? 0 : p;
    }),
  hints: [
    'Split "everything except position i" into two groups by where they sit.',
    'Everything to the left of i, times everything to the right of i. Can you get all the left products in one pass?',
    'Fill the output with left products going forwards. Then walk backwards with a running right product and multiply it in.',
  ],
  approach: `The product without \`i\` is (product of the left side) × (product of the right side). One forward pass writes the left products into the answer. One backward pass carries the right product in a single variable and multiplies it in. Zeros need no special case because nothing is ever divided.`,
  complexity: { time: 'O(n)', space: 'O(1) beyond the output' },
};

export const bestStreak: Problem = {
  slug: 'best-streak-on-the-ledger',
  title: 'Best streak on the ledger',
  difficulty: 'Medium',
  pattern: 'Dynamic programming',
  companies: ['amazon', 'microsoft'],
  statement: `\`days[i]\` is a shop's profit on day \`i\`, negative for a loss. Pick one unbroken stretch of at least one day.

Return the largest total profit any stretch can have.`,
  constraints: ['1 ≤ days.length ≤ 200,000', '−10,000 ≤ days[i] ≤ 10,000'],
  signature: { name: 'bestStreak', params: [{ name: 'days', type: 'int[]' }], returns: 'int' },
  samples: [
    { input: [[3, -5, 4, -1, 6, -8, 2]], note: '4 − 1 + 6 = 9.' },
    { input: [[-7, -2, -9]], note: 'You must pick at least one day, so the least bad day wins.' },
  ],
  edges: [[[-1]], [[0]], [[5, -5, 5]], [[-2, 1]]],
  random: (r, n) => [r.ints(Math.max(1, n), -9, 9)],
  scale: (n) => [Array.from({ length: Math.max(1, n) }, (_, i) => ((i * 7919) % 201) - 100)],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (days: number[]) => {
    let best = Number.NEGATIVE_INFINITY;
    let here = 0;
    for (const d of days) {
      here = Math.max(d, here + d);
      best = Math.max(best, here);
    }
    return best;
  },
  brute: (days: number[]) => {
    let best = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < days.length; i++)
      for (let j = i + 1; j <= days.length; j++)
        best = Math.max(
          best,
          days.slice(i, j).reduce((a, b) => a + b, 0),
        );
    return best;
  },
  hints: [
    'Fix the last day of the stretch. What are the only two choices for how it began?',
    'The best stretch ending today either extends the best one ending yesterday, or starts fresh today.',
    'Keep `here = max(day, here + day)` and remember the largest `here`. Start the best at the first day, not at zero.',
  ],
  approach: `Let \`here\` be the best total of a stretch ending today. Carrying yesterday's stretch only helps if it is positive, so \`here = max(day, here + day)\`. The answer is the largest \`here\` seen.

Starting \`best\` at 0 is the classic bug: it returns 0 when every day is a loss.`,
  complexity: { time: 'O(n)', space: 'O(1)' },
};

export const commonBadges: Problem = {
  slug: 'busiest-badges',
  title: 'Busiest badges',
  difficulty: 'Medium',
  pattern: 'Heaps',
  companies: ['amazon', 'meta', 'google'],
  statement: `A door logs a badge number each time it opens. Return the \`k\` badge numbers that appear most often, most frequent first. When two badges are tied, the **smaller number** comes first.`,
  constraints: [
    '1 ≤ log.length ≤ 200,000',
    '−1,000,000 ≤ log[i] ≤ 1,000,000',
    '1 ≤ k ≤ number of distinct badges',
  ],
  signature: {
    name: 'busiestBadges',
    params: [
      { name: 'log', type: 'int[]' },
      { name: 'k', type: 'int' },
    ],
    returns: 'int[]',
  },
  samples: [
    { input: [[7, 3, 7, 9, 3, 7], 2], note: 'Badge 7 opened the door 3 times and badge 3 twice.' },
    { input: [[4, 2, 4, 2, 8], 1], note: '2 and 4 are tied, so the smaller one wins.' },
  ],
  edges: [
    [[1], 1],
    [[-1, -1, 5], 2],
    [[3, 2, 1], 3],
    [[10, 9, 10, 9], 2],
  ],
  random: (r, n) => {
    const log = r.ints(Math.max(1, n), -4, 4);
    return [log, r.int(1, new Set(log).size)];
  },
  scale: (n) => [
    Array.from({ length: Math.max(1, n) }, (_, i) => (i * 7919) % 1_000_003),
    Math.max(1, Math.floor(n / 2)),
  ],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (log: number[], k: number) => {
    const count = new Map<number, number>();
    for (const b of log) count.set(b, (count.get(b) ?? 0) + 1);
    return [...count]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, k)
      .map(([b]) => b);
  },
  brute: (log: number[], k: number) => {
    const left = new Set(log);
    const out: number[] = [];
    while (out.length < k) {
      let pick: number | undefined;
      let most = -1;
      for (const b of left) {
        const c = log.filter((x) => x === b).length;
        if (c > most || (c === most && b < (pick as number))) [pick, most] = [b, c];
      }
      out.push(pick as number);
      left.delete(pick as number);
    }
    return out;
  },
  hints: [
    'Two jobs are mixed together here: counting, and picking the largest counts. Do them separately.',
    'After counting you only need the top k, not a full order. Which structure keeps the best k cheaply?',
    'Count with a map. Then keep a heap of size k ordered by (count, then reversed number), and pop it to read the answer.',
  ],
  approach: `Count every badge in a map. Sorting the distinct badges by (count descending, number ascending) gives O(d log d) for d distinct badges. A heap capped at \`k\` entries brings that to O(d log k), which matters when \`k\` is small.

The tie rule is where most wrong answers come from. In a min-heap that evicts the worst entry, the worst is the lowest count and, on a tie, the **larger** number.`,
  complexity: { time: 'O(n + d log k)', space: 'O(d)' },
};
