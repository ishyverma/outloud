import type { Problem } from '../types.ts';

export const freshPlaylist: Problem = {
  slug: 'no-repeats-playlist',
  title: 'No-repeats playlist',
  difficulty: 'Medium',
  pattern: 'Sliding window',
  companies: ['amazon', 'google', 'meta', 'microsoft'],
  statement: `A radio log is a string in which each character is a song. Return the length of the longest unbroken part of the log where **no song repeats**.`,
  constraints: ['0 ≤ log.length ≤ 200,000', 'Printable ASCII characters'],
  signature: { name: 'longestFreshRun', params: [{ name: 'log', type: 'string' }], returns: 'int' },
  samples: [
    { input: ['abcadb'], note: '"bcad" has four different songs.' },
    { input: ['zzzz'], note: 'Every longer part repeats z.' },
  ],
  edges: [[''], [' '], ['abba'], ['tmmzuxt'], ['a b a']],
  random: (r, n) => [r.text(n, 'abcde')],
  scale: (n) => [Array.from({ length: n }, (_, i) => String.fromCharCode(33 + (i % 90))).join('')],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (log: string) => {
    const last = new Map<string, number>();
    let start = 0;
    let best = 0;
    for (let i = 0; i < log.length; i++) {
      const c = log[i] as string;
      start = Math.max(start, (last.get(c) ?? -1) + 1);
      last.set(c, i);
      best = Math.max(best, i - start + 1);
    }
    return best;
  },
  brute: (log: string) => {
    let best = 0;
    for (let i = 0; i < log.length; i++)
      for (let j = i + 1; j <= log.length; j++)
        if (new Set(log.slice(i, j)).size === j - i) best = Math.max(best, j - i);
    return best;
  },
  hints: [
    'When a repeat appears, do you have to start again from scratch?',
    'Keep a window that is always repeat-free. When a new song is already inside, the left edge has to move. How far?',
    'Store the last index of each song. On a repeat, move the left edge to `last + 1`, but never backwards.',
  ],
  approach: `Slide a window whose contents are always distinct. The right edge takes each character in turn. If the character was last seen inside the window, jump the left edge just past that position.

**The left edge never moves back.** On \`abba\`, the final \`a\` was last seen at index 0, which is already outside the window. Without the \`max\`, you would count a window containing two b's.`,
  complexity: { time: 'O(n)', space: 'O(alphabet)' },
};

export const exactTotals: Problem = {
  slug: 'stretches-that-hit-the-target',
  title: 'Stretches that hit the target',
  difficulty: 'Medium',
  pattern: 'Arrays and hashing',
  companies: ['meta', 'google'],
  statement: `\`steps[i]\` is the change in a lift's floor on move \`i\`. Count the unbroken stretches of moves whose changes add up to exactly \`target\`.`,
  constraints: [
    '1 ≤ steps.length ≤ 200,000',
    '−1,000 ≤ steps[i] ≤ 1,000',
    '−100,000,000 ≤ target ≤ 100,000,000',
    'The answer fits in a 32-bit integer',
  ],
  signature: {
    name: 'countStretches',
    params: [
      { name: 'steps', type: 'int[]' },
      { name: 'target', type: 'int' },
    ],
    returns: 'int',
  },
  samples: [
    { input: [[2, 1, -1, 2], 2], note: '[2], [2, 1, −1], [1, −1, 2] and the final [2].' },
    { input: [[1, 1], 5] },
  ],
  edges: [
    [[0, 0, 0], 0],
    [[-1], -1],
    [[1], 0],
    [[3, -3, 3], 3],
  ],
  random: (r, n) => [r.ints(Math.max(1, n), -3, 3), r.int(-4, 4)],
  scale: (n) => [Array.from({ length: Math.max(1, n) }, (_, i) => (i % 1000) + 1), 100_000_000],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (steps: number[], target: number) => {
    const seen = new Map([[0, 1]]);
    let sum = 0;
    let total = 0;
    for (const s of steps) {
      sum += s;
      total += seen.get(sum - target) ?? 0;
      seen.set(sum, (seen.get(sum) ?? 0) + 1);
    }
    return total;
  },
  brute: (steps: number[], target: number) => {
    let total = 0;
    for (let i = 0; i < steps.length; i++)
      for (let j = i + 1; j <= steps.length; j++)
        if (steps.slice(i, j).reduce((a, b) => a + b, 0) === target) total++;
    return total;
  },
  hints: [
    'A sliding window feels natural. What do negative numbers do to it?',
    'The total of a stretch is one running total minus an earlier running total.',
    'Keep a map from running total to how often it has occurred, starting with 0 seen once. At each step add the count for `sum - target`.',
  ],
  approach: `Negative values break a sliding window, because growing it can lower the total. Use running totals instead: the stretch from i to j adds up to \`S[j] - S[i]\`. For each position, the number of stretches ending there is the number of earlier totals equal to \`sum - target\`.

Seed the map with \`{0: 1}\` for the empty prefix, or you will miss every stretch that starts at the beginning.`,
  complexity: { time: 'O(n)', space: 'O(n)' },
};

export const rainTanks: Problem = {
  slug: 'rain-between-rooftops',
  title: 'Rain between rooftops',
  difficulty: 'Hard',
  pattern: 'Two pointers',
  companies: ['amazon', 'google', 'meta'],
  statement: `\`roofs[i]\` is the height of a building one metre wide, with the buildings standing side by side. After heavy rain, water settles wherever there is a taller building on both sides.

Return how many square metres of water the skyline holds.`,
  constraints: ['1 ≤ roofs.length ≤ 200,000', '0 ≤ roofs[i] ≤ 10,000'],
  signature: { name: 'heldRain', params: [{ name: 'roofs', type: 'int[]' }], returns: 'int' },
  samples: [
    { input: [[4, 1, 2, 0, 3]], note: '2 + 1 + 3 = 6 above the three low roofs.' },
    { input: [[1, 2, 3]], note: 'Water runs off the left side.' },
  ],
  edges: [[[0]], [[5, 5]], [[3, 0, 3]], [[2, 0, 1, 0, 2]], [[5, 1, 1, 1]]],
  random: (r, n) => [r.ints(Math.max(1, n), 0, 6)],
  scale: (n) => [Array.from({ length: Math.max(1, n) }, (_, i) => (i * 7919) % 10_000)],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (h: number[]) => {
    let l = 0;
    let r = h.length - 1;
    let maxL = 0;
    let maxR = 0;
    let water = 0;
    while (l < r) {
      if ((h[l] as number) < (h[r] as number)) {
        maxL = Math.max(maxL, h[l] as number);
        water += maxL - (h[l++] as number);
      } else {
        maxR = Math.max(maxR, h[r] as number);
        water += maxR - (h[r--] as number);
      }
    }
    return water;
  },
  brute: (h: number[]) =>
    h.reduce(
      (sum, x, i) => sum + Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - x,
      0,
    ),
  hints: [
    'Forget pools. How much water sits above one single building?',
    'It is min(tallest on the left, tallest on the right) minus its own height. How can you avoid rescanning for those?',
    'Put a pointer at each end and always move the lower one. On that side the limiting wall is already known.',
  ],
  approach: `Above building \`i\` the water reaches \`min(tallest left, tallest right)\`. Two arrays of running maximums give O(n) time and O(n) space.

To drop the arrays, start a pointer at each end and move the **lower** one. If the left roof is lower than the right one, something at least that tall exists on the right, so the left maximum alone decides the water level there.`,
  complexity: { time: 'O(n)', space: 'O(1)' },
};

export const nestedLabels: Problem = {
  slug: 'packing-labels',
  title: 'Packing labels',
  difficulty: 'Easy',
  pattern: 'Stack',
  companies: ['amazon', 'meta', 'microsoft'],
  statement: `A packing machine prints an opening mark when it starts a container and a closing mark when it seals it: \`()\` for bags, \`[]\` for boxes, \`{}\` for crates. A container has to be sealed before the one around it.

Given the printed \`marks\`, return whether everything was opened and sealed correctly.`,
  constraints: ['0 ≤ marks.length ≤ 200,000', 'Only the characters ()[]{}'],
  signature: {
    name: 'sealedCorrectly',
    params: [{ name: 'marks', type: 'string' }],
    returns: 'bool',
  },
  samples: [
    { input: ['{[()]}()'] },
    { input: ['([)]'], note: 'The box was opened inside the bag but sealed after it.' },
  ],
  edges: [[''], ['('], [')'], ['(('], ['){']],
  random: (r, n) => {
    let s = '';
    const open: string[] = [];
    for (let i = 0; i < n; i++) {
      if (open.length && r.int(0, 1)) s += open.pop();
      else {
        const pair = ['()', '[]', '{}'][r.int(0, 2)] as string;
        s += pair[0];
        open.push(pair[1] as string);
      }
    }
    if (r.int(0, 3)) s += open.reverse().join('');
    return [r.int(0, 3) ? s : s + r.text(1, ')]}')];
  },
  scale: (n) => ['('.repeat(Math.floor(n / 2)) + ')'.repeat(Math.floor(n / 2))],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (marks: string) => {
    const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
    const open: string[] = [];
    for (const c of marks) {
      const need = pairs[c];
      if (!need) open.push(c);
      else if (open.pop() !== need) return false;
    }
    return open.length === 0;
  },
  brute: (marks: string) => {
    let s = marks;
    for (let before = ''; before !== s; ) {
      before = s;
      s = s.replace('()', '').replace('[]', '').replace('{}', '');
    }
    return s === '';
  },
  hints: [
    'When a closing mark arrives, which earlier opening mark must it match?',
    'Always the most recent one that is still open. Which structure hands you the most recent item?',
    'Push opening marks. On a closing mark, pop and compare. At the end, nothing may be left open.',
  ],
  approach: `The container that must be sealed next is always the last one opened, which is exactly what a stack gives you. There are three ways to fail: a closing mark with nothing open, a mismatch, and something still open at the end. The last one is the check people forget.`,
  complexity: { time: 'O(n)', space: 'O(n)' },
};

export const warmerDay: Problem = {
  slug: 'waiting-for-a-warmer-day',
  title: 'Waiting for a warmer day',
  difficulty: 'Medium',
  pattern: 'Stack',
  companies: ['amazon', 'google', 'meta'],
  statement: `\`temps[i]\` is the temperature on day \`i\`. For every day, return how many days you wait until a **strictly warmer** one. Use \`0\` if no later day is warmer.`,
  constraints: ['1 ≤ temps.length ≤ 200,000', '−200,000 ≤ temps[i] ≤ 200,000'],
  signature: { name: 'daysToWait', params: [{ name: 'temps', type: 'int[]' }], returns: 'int[]' },
  samples: [
    { input: [[21, 19, 18, 20, 25]] },
    { input: [[30, 30, 29]], note: 'Equal is not warmer.' },
  ],
  edges: [[[1]], [[1, 2]], [[2, 1]], [[5, 5, 6]]],
  random: (r, n) => [r.ints(Math.max(1, n), 0, 6)],
  scale: (n) => [Array.from({ length: Math.max(1, n) }, (_, i) => -i)],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (t: number[]) => {
    const out = new Array<number>(t.length).fill(0);
    const waiting: number[] = [];
    for (let i = 0; i < t.length; i++) {
      while (waiting.length && (t[waiting.at(-1) as number] as number) < (t[i] as number)) {
        const j = waiting.pop() as number;
        out[j] = i - j;
      }
      waiting.push(i);
    }
    return out;
  },
  brute: (t: number[]) =>
    t.map((x, i) => {
      const j = t.findIndex((y, k) => k > i && y > x);
      return j < 0 ? 0 : j - i;
    }),
  hints: [
    'Turn it round. When a warm day arrives, which earlier days has it just answered?',
    'Keep the days that are still waiting. What order do their temperatures have to be in?',
    'Keep a stack of waiting indices whose temperatures never rise. While today is warmer than the top, pop it and record the gap.',
  ],
  approach: `Keep a stack of days still waiting for an answer. Their temperatures never increase from bottom to top, since a warmer day would already have answered the ones below it. Each new day pops every cooler day and records the distance.

The inner loop looks quadratic, but each day is pushed once and popped at most once, so the total work is O(n). Expect to be asked to defend that.`,
  complexity: { time: 'O(n)', space: 'O(n)' },
};
