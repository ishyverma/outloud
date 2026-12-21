import type { Problem } from '../types.ts';

export const exactChange: Problem = {
  slug: 'exact-change',
  title: 'Exact change',
  difficulty: 'Medium',
  pattern: 'Dynamic programming',
  companies: ['amazon', 'google', 'microsoft'],
  statement: `A vending machine has an unlimited supply of each coin in \`coins\`. Return the fewest coins that add up to exactly \`amount\`, or \`-1\` if it can't be done.`,
  constraints: ['1 ≤ coins.length ≤ 12', '1 ≤ coins[i] ≤ 1,000,000', '0 ≤ amount ≤ 20,000'],
  signature: {
    name: 'fewestCoins',
    params: [
      { name: 'coins', type: 'int[]' },
      { name: 'amount', type: 'int' },
    ],
    returns: 'int',
  },
  samples: [
    {
      input: [[1, 5, 6], 10],
      note: '5 + 5. Taking the biggest coin first gives 6 + 1 + 1 + 1 + 1.',
    },
    { input: [[4], 6] },
  ],
  edges: [
    [[1], 0],
    [[2], 1],
    [[1000000], 5],
    [[3, 7], 5],
    [[2, 2], 4],
  ],
  random: (r, n) => [r.ints(r.int(1, 4), 1, 9), r.int(0, Math.max(1, n))],
  scale: (n) => [[1, 3, 7, 11, 19, 37, 53, 71, 97, 113, 211, 499], n],
  maxN: 20_000,
  targetGrowth: 1,
  solve: (coins: number[], amount: number) => {
    const best = new Array<number>(amount + 1).fill(Number.POSITIVE_INFINITY);
    best[0] = 0;
    for (let a = 1; a <= amount; a++)
      for (const c of coins)
        if (c <= a) best[a] = Math.min(best[a] as number, (best[a - c] as number) + 1);
    const out = best[amount] as number;
    return Number.isFinite(out) ? out : -1;
  },
  brute: (coins: number[], amount: number) => {
    let reach = new Set([0]);
    for (let used = 0; used <= amount; used++) {
      if (reach.has(amount)) return used;
      reach = new Set(
        [...reach].flatMap((x) => coins.map((c) => x + c)).filter((x) => x <= amount),
      );
    }
    return -1;
  },
  hints: [
    'Taking the biggest coin first fails on the first example. Work out why before moving on.',
    'Suppose you know the last coin. What smaller question is left?',
    'Let best[a] be the fewest coins for amount a. Then best[a] = 1 + the smallest best[a − coin]. Fill it from 0 upwards.',
  ],
  approach: `Greedy fails because a large coin can leave an awkward remainder. Define \`best[a]\` as the fewest coins for amount \`a\`. The last coin is one of the given coins, so \`best[a] = 1 + min(best[a - c])\`.

Use a real "impossible" value. A large integer maximum overflows in C++ and Java when you add 1, so \`amount + 1\` is a safe stand-in for infinity.`,
  complexity: { time: 'O(amount × coins)', space: 'O(amount)' },
};

export const risingRatings: Problem = {
  slug: 'rising-ratings',
  title: 'Rising ratings',
  difficulty: 'Medium',
  pattern: 'Dynamic programming',
  companies: ['google', 'microsoft'],
  statement: `\`ratings\` lists a player's rating after each match. Delete as few matches as you like, keeping the order of the rest, so that the remaining ratings are **strictly increasing**.

Return the largest number of matches you can keep.`,
  constraints: ['1 ≤ ratings.length ≤ 200,000', '−1,000,000 ≤ ratings[i] ≤ 1,000,000'],
  signature: { name: 'longestRise', params: [{ name: 'ratings', type: 'int[]' }], returns: 'int' },
  samples: [{ input: [[5, 1, 4, 2, 3, 9]], note: 'Keep 1, 2, 3, 9.' }, { input: [[7, 7, 7]] }],
  edges: [[[1]], [[2, 1]], [[1, 2]], [[4, 10, 4, 3, 8, 9]]],
  random: (r, n) => [r.ints(Math.max(1, Math.min(11, n)), 0, 9)],
  scale: (n) => [Array.from({ length: Math.max(1, n) }, (_, i) => i)],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (ratings: number[]) => {
    const tails: number[] = [];
    for (const x of ratings) {
      let lo = 0;
      let hi = tails.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((tails[mid] as number) < x) lo = mid + 1;
        else hi = mid;
      }
      tails[lo] = x;
    }
    return tails.length;
  },
  brute: (ratings: number[]) => {
    let best = 0;
    for (let mask = 1; mask < 1 << ratings.length; mask++) {
      const kept = ratings.filter((_, i) => mask & (1 << i));
      if (kept.every((x, i) => i === 0 || (kept[i - 1] as number) < x))
        best = Math.max(best, kept.length);
    }
    return best;
  },
  hints: [
    'Ask for the longest rise that ends at each match. That gives a correct O(n²) answer. Get that first.',
    'For rises of the same length, which last value leaves the most room to grow?',
    'Keep tails[k] = the smallest last value of a rise of length k + 1. It stays sorted, so place each rating with a binary search.',
  ],
  approach: `The O(n²) version asks, for each match, which earlier rise it can extend. The faster version keeps \`tails[k]\`, the smallest final value of any rise of length \`k + 1\`. Each rating replaces the first tail that is not smaller, or extends the list.

\`tails\` is **not** the actual sequence; only its length is meaningful. Use a lower bound (first tail ≥ x), because equal ratings don't count as rising.`,
  complexity: { time: 'O(n log n)', space: 'O(n)' },
};

export const typoDistance: Problem = {
  slug: 'typo-distance',
  title: 'Typo distance',
  difficulty: 'Hard',
  pattern: 'Dynamic programming',
  companies: ['google', 'amazon', 'microsoft'],
  statement: `A spell checker measures how far \`typed\` is from \`meant\`. One edit inserts a letter, deletes a letter, or replaces a letter with another.

Return the fewest edits that turn \`typed\` into \`meant\`.`,
  constraints: ['0 ≤ typed.length, meant.length ≤ 1,000', 'Lowercase English letters'],
  signature: {
    name: 'fewestEdits',
    params: [
      { name: 'typed', type: 'string' },
      { name: 'meant', type: 'string' },
    ],
    returns: 'int',
  },
  samples: [
    {
      input: ['recieve', 'receive'],
      note: 'Replace two letters. Swapping neighbours is not a single edit here.',
    },
    { input: ['', 'abc'] },
  ],
  edges: [
    ['', ''],
    ['a', 'a'],
    ['a', ''],
    ['ab', 'ba'],
    ['horse', 'ros'],
  ],
  random: (r, n) => [
    r.text(r.int(0, Math.min(6, n)), 'abc'),
    r.text(r.int(0, Math.min(6, n)), 'abc'),
  ],
  scale: (n) => [
    'ab'.repeat(Math.ceil(n / 2)).slice(0, n),
    'ba'.repeat(Math.ceil(n / 2)).slice(0, n),
  ],
  maxN: 1000,
  targetGrowth: 2,
  solve: (a: string, b: string) => {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++)
        next[j] = Math.min(
          (row[j] as number) + 1,
          (next[j - 1] as number) + 1,
          (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
        );
      row = next;
    }
    return row[b.length];
  },
  brute: (a: string, b: string) => {
    const go = (i: number, j: number): number => {
      if (i === a.length) return b.length - j;
      if (j === b.length) return a.length - i;
      if (a[i] === b[j]) return go(i + 1, j + 1);
      return 1 + Math.min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1));
    };
    return go(0, 0);
  },
  hints: [
    'Look only at the last letter of each word. If they match, what remains? If not, which three moves do you have?',
    'Each move leaves a shorter pair of prefixes. How many different pairs of prefixes exist?',
    'Let d[i][j] be the edits from the first i letters to the first j. Matching letters copy the diagonal; otherwise take 1 + the smallest of three neighbours.',
  ],
  approach: `Let \`d[i][j]\` be the fewest edits between the first \`i\` letters of \`typed\` and the first \`j\` of \`meant\`. If the last letters match, \`d[i][j] = d[i-1][j-1]\`. Otherwise it is 1 plus the smallest of delete \`d[i-1][j]\`, insert \`d[i][j-1]\` and replace \`d[i-1][j-1]\`.

The first row and column count pure insertions and deletions. Each row needs only the one above it, so O(meant) memory is enough.`,
  complexity: { time: 'O(typed × meant)', space: 'O(meant)' },
};

export const splitHashtag: Problem = {
  slug: 'split-the-hashtag',
  title: 'Split the hashtag',
  difficulty: 'Medium',
  pattern: 'Dynamic programming',
  companies: ['meta', 'amazon', 'google'],
  statement: `A hashtag drops the spaces between words. Given \`tag\` and a dictionary \`words\`, return whether \`tag\` can be split completely into dictionary words. A word may be used more than once.`,
  constraints: [
    '1 ≤ tag.length ≤ 2,000',
    '1 ≤ words.length ≤ 200',
    '1 ≤ words[i].length ≤ 20',
    'Lowercase English letters',
  ],
  signature: {
    name: 'canSplit',
    params: [
      { name: 'tag', type: 'string' },
      { name: 'words', type: 'string[]' },
    ],
    returns: 'bool',
  },
  samples: [
    { input: ['learnoutloud', ['out', 'learn', 'loud', 'lo']] },
    { input: ['abcd', ['a', 'abc', 'b', 'cd']], note: '"abc" leaves "d", but a + b + cd works.' },
  ],
  edges: [
    ['a', ['b']],
    ['aaaa', ['aa']],
    ['aaa', ['aa']],
    ['catsandog', ['cats', 'dog', 'sand', 'and', 'cat']],
  ],
  random: (r, n) => [
    r.text(Math.max(1, Math.min(10, n)), 'ab'),
    Array.from({ length: r.int(1, 4) }, () => r.text(r.int(1, 3), 'ab')),
  ],
  scale: (n) => [
    `${'a'.repeat(Math.max(1, n - 1))}b`,
    Array.from({ length: 20 }, (_, i) => 'a'.repeat(i + 1)),
  ],
  maxN: 2000,
  targetGrowth: 1,
  solve: (tag: string, words: string[]) => {
    const dict = new Set(words);
    const longest = Math.max(...words.map((w) => w.length));
    const ok = [true];
    for (let end = 1; end <= tag.length; end++) {
      ok[end] = false;
      for (let start = Math.max(0, end - longest); start < end && !ok[end]; start++)
        ok[end] = (ok[start] as boolean) && dict.has(tag.slice(start, end));
    }
    return ok[tag.length];
  },
  brute: (tag: string, words: string[]) => {
    const go = (rest: string): boolean =>
      rest === '' || words.some((w) => rest.startsWith(w) && go(rest.slice(w.length)));
    return go(tag);
  },
  hints: [
    'Try the first word that fits, then the rest. When does this approach explode?',
    'The same ending gets tested again and again. How many different endings are there?',
    'Let ok[i] mean "the first i letters can be split". ok[i] is true if some ok[j] is true and tag[j..i] is a word.',
  ],
  approach: `Trying every split by recursion is exponential on input like \`aaaa…b\`, yet there are only \`n\` different suffixes. Let \`ok[i]\` say whether the first \`i\` letters can be split, with \`ok[0] = true\`. Then \`ok[i]\` holds if some \`ok[j]\` holds and \`tag[j..i]\` is in the dictionary.

Only look back as far as the longest word. That turns O(n²) checks into O(n × longest word).`,
  complexity: { time: 'O(n × L²), L the longest word', space: 'O(n)' },
};
