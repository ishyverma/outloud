// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { grid, letters, noise, one, seq, spans, subsets, sum, two } from './kit.ts';

const pattern = 'Dynamic programming';
const M = 1_000_000_007;
const few = (r, n, k) => Math.min(one(n), r.int(1, k));
const texts = {
  random: (r, n) => [r.text(one(n), 'abc'), r.text(one(n), 'abc')],
  scale: (n) => [
    seq(n, (i) => letters[i % 3]).join(''),
    seq(n, (i) => letters[(i * 5 + (i >> 3)) % 3]).join(''),
  ],
};
const flip = (s) => [...s].reverse().join('');
const lcs = (a, b) => {
  let p = new Array(b.length + 1).fill(0);
  for (const x of a) {
    const q = [0];
    for (let j = 0; j < b.length; j++) q.push(x === b[j] ? p[j] + 1 : Math.max(p[j + 1], q[j]));
    p = q;
  }
  return p.at(-1);
};
const slowLcs = (a, b) =>
  !a || !b
    ? 0
    : a[0] === b[0]
      ? 1 + slowLcs(a.slice(1), b.slice(1))
      : Math.max(slowLcs(a.slice(1), b), slowLcs(a, b.slice(1)));
const row = (a) => {
  let [x, y] = [0, 0];
  for (const v of a) [x, y] = [y, Math.max(y, x + v)];
  return y;
};

export default [
  problem({
    title: 'Ways up the stairs',
    level: 'Easy',
    pattern,
    say: 'You climb a staircase of `steps` steps, taking one or two at a time. Return how many different ways there are to reach the top.',
    limits: ['1 ≤ steps ≤ 45'],
    sig: 'waysUp(steps: int) -> int',
    samples: [[[3], '1+1+1, 1+2 and 2+1.'], [[5]]],
    edges: [[1], [2], [20]],
    random: (r) => [r.int(1, 20)],
    scale: (n) => [n],
    maxN: 45,
    solve: (n) => {
      let [a, b] = [1, 1];
      for (let i = 1; i < n; i++) [a, b] = [b, a + b];
      return b;
    },
    brute: (n) =>
      (n < 2 ? 1 : 0) ||
      (function go(k) {
        return k < 2 ? 1 : go(k - 1) + go(k - 2);
      })(n),
    hints: [
      'Think about your last move. Where could you have been before it?',
      'One step below or two steps below. How do those ways combine?',
      'ways(n) = ways(n − 1) + ways(n − 2). Only the last two values are needed.',
    ],
    approach:
      'Every route ends with a single or a double step, and those groups do not overlap, so add them. Plain recursion repeats the same work exponentially. Going upward with two variables is linear.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Toll stairs',
    level: 'Easy',
    pattern,
    say: 'Standing on step `i` costs `toll[i]`. From a step you can climb one or two. You may start on step 0 or step 1. Return the lowest cost to get past the last step.',
    limits: ['2 ≤ toll.length ≤ 100,000', '0 ≤ toll[i] ≤ 1,000'],
    sig: 'cheapestClimb(toll: int[]) -> int',
    samples: [[[[10, 15, 20]], 'Start on step 1 and pay 15.']],
    edges: [[[0, 0]], [[1, 2]], [[1, 100, 1, 1, 100, 1]]],
    random: (r, n) => [r.ints(two(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 1000))],
    maxN: 100_000,
    solve: (a) => {
      let [x, y] = [0, 0];
      for (const v of a) [x, y] = [y, v + Math.min(x, y)];
      return Math.min(x, y);
    },
    brute: (a) => {
      const go = (i) => (i >= a.length ? 0 : a[i] + Math.min(go(i + 1), go(i + 2)));
      return Math.min(go(0), go(1));
    },
    hints: [
      'What is the cheapest way to be standing on step i?',
      'Its toll, plus the cheaper of the two steps below.',
      'Carry the last two costs upward. The answer is the smaller of the final two, since you can leave from either.',
    ],
    approach:
      'The best cost of a step depends only on the two below it. The top is past the end, so compare the last two steps.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Fruit trees with a rule',
    level: 'Medium',
    pattern,
    say: 'Trees stand in a row with `fruit[i]` fruit on each. You may not pick from two **neighbouring** trees. Return the most fruit you can pick.',
    limits: ['1 ≤ fruit.length ≤ 100,000', '0 ≤ fruit[i] ≤ 10,000'],
    sig: 'mostFruit(fruit: int[]) -> int',
    samples: [[[[2, 7, 9, 3, 1]], '2 + 9 + 1.'], [[[2, 1, 1, 2]]]],
    edges: [[[5]], [[1, 2]], [[0, 0, 0]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 10_000))],
    maxN: 100_000,
    solve: row,
    brute: (a) =>
      Math.max(
        ...subsets(a.map((x, i) => [x, i]))
          .filter((s) => s.every(([, i], k) => !k || i - s[k - 1][1] > 1))
          .map((s) => sum(s.map((x) => x[0]))),
      ),
    hints: [
      'Stand at the last tree. What are your two choices?',
      'Pick it and skip the one before, or leave it.',
      'best(i) = max(best(i − 1), best(i − 2) + fruit[i]). Two variables are enough.',
    ],
    approach:
      'Taking every second tree fails on `2, 1, 1, 2`. For each tree, compare leaving it with taking it plus the best up to two trees back.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Fruit trees around a pond',
    level: 'Medium',
    pattern,
    say: 'Now the trees stand in a **circle**, so the first and last are neighbours too. Return the most fruit you can pick without picking from two neighbours.',
    limits: ['1 ≤ fruit.length ≤ 100,000', '0 ≤ fruit[i] ≤ 10,000'],
    sig: 'fruitAroundPond(fruit: int[]) -> int',
    samples: [[[[2, 3, 2]]], [[[1, 2, 3, 1]]]],
    edges: [[[5]], [[1, 2]], [[4, 1, 1, 4]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 10_000))],
    maxN: 100_000,
    solve: (a) => (a.length === 1 ? a[0] : Math.max(row(a.slice(1)), row(a.slice(0, -1)))),
    brute: (a) =>
      Math.max(
        ...subsets(a.map((x, i) => [x, i]))
          .filter(
            (s) =>
              s.length < 2 ||
              s.every(([, i], k) => (s[(k + 1) % s.length][1] - i + a.length) % a.length > 1),
          )
          .map((s) => sum(s.map((x) => x[0]))),
      ),
    hints: [
      'Which extra pair is now forbidden?',
      'The first with the last. So at least one of them is left out.',
      'Solve the row without the first tree, and the row without the last, and take the better one.',
    ],
    approach:
      'The two ends can never both be used, so the circle becomes two ordinary rows. With a single tree both rows would be empty, so handle that apart.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Paths past the potholes',
    level: 'Medium',
    pattern,
    say: 'Walk from the top-left to the bottom-right of a grid, moving only right or down. A `1` is a pothole you cannot step on. Return the number of paths, modulo 1,000,000,007.',
    limits: ['1 ≤ rows, columns ≤ 400'],
    sig: 'potholePaths(street: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 0, 0],
            [0, 1, 0],
            [0, 0, 0],
          ],
        ],
      ],
    ],
    edges: [
      [[[0]]],
      [[[1]]],
      [
        [
          [0, 1],
          [1, 0],
        ],
      ],
    ],
    random: (r, n) => [
      grid(r, Math.min(20, one(n)), r.int(1, 6), 0, 4).map((x) => x.map((v) => (v === 4 ? 1 : 0))),
    ],
    scale: (n) => [seq(n, () => new Array(n).fill(0))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      const d = new Array(g[0].length).fill(0);
      d[0] = 1;
      for (const r of g)
        r.forEach((x, j) => {
          d[j] = x ? 0 : (d[j] + (j ? d[j - 1] : 0)) % M;
        });
      return d.at(-1);
    },
    brute: (g) => {
      const go = (i, j) =>
        i >= g.length || j >= g[0].length || g[i][j]
          ? 0
          : i === g.length - 1 && j === g[0].length - 1
            ? 1
            : go(i + 1, j) + go(i, j + 1);
      return go(0, 0) % M;
    },
    hints: [
      'From which cells can you arrive at a given cell?',
      'From above or from the left. What about a pothole?',
      'paths(cell) = paths(above) + paths(left), and 0 for potholes. One row of numbers is enough.',
    ],
    approach:
      'Count the paths into each cell row by row. When reusing one row, the old value is the count from above and the new one beside it is the count from the left.',
    cost: ['O(rows · columns)', 'O(columns)'],
  }),
  problem({
    title: 'Cheapest delivery route',
    level: 'Medium',
    pattern,
    say: 'Each crossing charges a fee. Go from the top-left to the bottom-right, moving only right or down. Return the lowest total, including both ends.',
    limits: ['1 ≤ rows, columns ≤ 400', '0 ≤ fee ≤ 1,000'],
    sig: 'cheapestRoute(fees: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 3, 1],
            [1, 5, 1],
            [4, 2, 1],
          ],
        ],
        '1, 3, 1, 1, 1.',
      ],
    ],
    edges: [[[[5]]], [[[1, 2, 3]]], [[[1], [2]]]],
    random: (r, n) => [grid(r, Math.min(20, one(n)), r.int(1, 6), 0, 9)],
    scale: (n) => [seq(n, (i) => seq(n, (j) => noise(i * n + j, 1000)))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      const d = new Array(g[0].length).fill(Infinity);
      d[0] = 0;
      for (const r of g)
        r.forEach((x, j) => {
          d[j] = x + Math.min(d[j], j ? d[j - 1] : Infinity);
        });
      return d.at(-1);
    },
    brute: (g) => {
      const go = (i, j) =>
        i >= g.length || j >= g[0].length
          ? Infinity
          : i === g.length - 1 && j === g[0].length - 1
            ? g[i][j]
            : g[i][j] + Math.min(go(i + 1, j), go(i, j + 1));
      return go(0, 0);
    },
    hints: [
      'Always taking the cheaper next crossing can lead somewhere expensive.',
      'What is the cheapest way to arrive at one crossing?',
      'Its fee plus the smaller of arriving from above or from the left. Fill the grid row by row.',
    ],
    approach:
      'Each crossing has only two ways in, so its best total is its fee plus the better of those. The first row and column have just one way in.',
    cost: ['O(rows · columns)', 'O(columns)'],
  }),
  problem({
    title: 'Down the pyramid',
    level: 'Medium',
    pattern,
    say: 'Row `i` of a pyramid has `i + 1` numbers. Start at the top. From position `j` you go to position `j` or `j + 1` in the next row. Return the smallest total from top to bottom.',
    limits: ['1 ≤ pyramid.length ≤ 500', '−10,000 ≤ value ≤ 10,000'],
    sig: 'downPyramid(pyramid: int[][]) -> int',
    samples: [[[[[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]]], '2 + 3 + 5 + 1.']],
    edges: [[[[-5]]], [[[1], [2, 3]]]],
    random: (r, n) => [seq(one(n), (i) => r.ints(i + 1, -9, 9))],
    scale: (n) => [seq(n, (i) => seq(i + 1, (j) => noise(i * n + j, 20_000) - 10_000))],
    maxN: 500,
    growth: 2,
    solve: (t) => {
      let d = [...t.at(-1)];
      for (let i = t.length - 2; i >= 0; i--) d = t[i].map((x, j) => x + Math.min(d[j], d[j + 1]));
      return d[0];
    },
    brute: (t) => {
      const go = (i, j) =>
        i === t.length ? 0 : t[i][j] + Math.min(go(i + 1, j), go(i + 1, j + 1));
      return go(0, 0);
    },
    hints: [
      'The number of routes doubles with each row. What do many of them share?',
      'Everything below a given number. So what is the best total from there down?',
      'Start at the bottom row. Each number above becomes itself plus the smaller of the two below it. The top holds the answer.',
    ],
    approach:
      'Going from the bottom up avoids edge cases, because every number has exactly two below it. One row of memory is enough.',
    cost: ['O(rows²)', 'O(rows)'],
  }),
  problem({
    title: 'Secret agent numbers',
    level: 'Medium',
    pattern,
    say: 'Letters are sent as numbers: `A` is 1 up to `Z`, which is 26, with nothing between them. Return how many ways `code` can be read. A letter never starts with 0.',
    limits: ['1 ≤ code.length ≤ 45', 'Digits only'],
    sig: 'waysToRead(code: string) -> int',
    samples: [[['226'], '2 2 6, 22 6 and 2 26.'], [['06']]],
    edges: [['0'], ['10'], ['27'], ['100'], ['2101']],
    random: (r, n) => [r.text(few(r, n, 12), '0112223')],
    scale: (n) => ['1'.repeat(n)],
    maxN: 45,
    solve: (s) => {
      let [a, b] = [0, 1];
      for (let i = 0; i < s.length; i++) {
        const two2 = i && s[i - 1] !== '0' && Number(s.slice(i - 1, i + 1)) <= 26;
        [a, b] = [b, (s[i] !== '0' ? b : 0) + (two2 ? a : 0)];
      }
      return b;
    },
    brute: (s) => {
      const go = (t) =>
        t === ''
          ? 1
          : seq(26, (i) => String(i + 1))
              .filter((k) => t.startsWith(k))
              .reduce((c, k) => c + go(t.slice(k.length)), 0);
      return go(s);
    },
    hints: [
      'Look at the end of the code. How long can the last letter be?',
      'One digit or two. When is each allowed?',
      'One digit if it is not 0. Two if they are between 10 and 26. Add the ways for what comes before.',
    ],
    approach:
      'It is the staircase problem with conditions on each step. Zeros cause the mistakes: a 0 can only be the end of 10 or 20.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'What two playlists share',
    level: 'Medium',
    pattern,
    say: 'Two playlists are written as letters, one for each song. Remove songs from both until they are identical, keeping the order. Return the longest playlist you can be left with.',
    limits: ['1 ≤ a.length, b.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'sharedPlaylist(a: string, b: string) -> int',
    samples: [[['abcde', 'ace']], [['abc', 'def']]],
    edges: [
      ['a', 'a'],
      ['ab', 'ba'],
    ],
    ...texts,
    maxN: 1000,
    growth: 2,
    solve: lcs,
    brute: slowLcs,
    hints: [
      'Compare the last songs. What if they are the same?',
      'Keep that song and solve the rest. What if they differ?',
      'One of the two is dropped, so take the better of the two options. Fill a table over prefixes of both.',
    ],
    approach:
      'If the last letters match, add one to the answer without them. Otherwise drop one side or the other. Each cell needs only the row above and the cell to its left.',
    cost: ['O(n · m)', 'O(m)'],
  }),
  problem({
    title: 'Longest shared riff',
    level: 'Medium',
    pattern,
    say: 'Return the length of the longest **unbroken** run of notes that appears in both tunes.',
    limits: ['1 ≤ a.length, b.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'sharedRiff(a: string, b: string) -> int',
    samples: [[['abcxyz', 'xyzabc']], [['ab', 'cd']]],
    edges: [
      ['a', 'a'],
      ['aaa', 'aa'],
    ],
    ...texts,
    maxN: 1000,
    growth: 2,
    solve: (a, b) => {
      let p = new Array(b.length + 1).fill(0);
      let best = 0;
      for (const x of a) {
        const q = [0];
        for (let j = 0; j < b.length; j++) {
          q.push(x === b[j] ? p[j] + 1 : 0);
          best = Math.max(best, q[j + 1]);
        }
        p = q;
      }
      return best;
    },
    brute: (a, b) =>
      Math.max(
        0,
        ...spans(a.length)
          .filter(([i, j]) => b.includes(a.slice(i, j)))
          .map(([i, j]) => j - i),
      ),
    hints: [
      'Look at runs that **end** at a given note in each tune.',
      'If those notes differ, the length is 0. If they match?',
      'One more than the run ending just before both. The answer is the largest value anywhere in the table.',
    ],
    approach:
      'Unlike the version with gaps, a mismatch resets the length to 0, and the answer can be in any cell, not just the last.',
    cost: ['O(n · m)', 'O(m)'],
  }),
  problem({
    title: 'Longest mirror by deleting',
    level: 'Medium',
    pattern,
    say: 'Delete any letters from `text`, keeping the order of the rest, so that it reads the same in both directions. Return the greatest length you can keep.',
    limits: ['1 ≤ text.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'mirrorByDeleting(text: string) -> int',
    samples: [[['bbbab'], 'bbbb.'], [['cbbd']]],
    edges: [['a'], ['ab'], ['agbdba']],
    random: (r, n) => [r.text(one(n), 'abc')],
    scale: (n) => [seq(n, (i) => letters[(i * 5 + (i >> 3)) % 4]).join('')],
    maxN: 1000,
    growth: 2,
    solve: (s) => lcs(s, flip(s)),
    brute: (s) =>
      Math.max(
        ...subsets([...s])
          .map((x) => x.join(''))
          .filter((x) => x === flip(x))
          .map((x) => x.length),
      ),
    hints: [
      'Compare the first and last letters. What if they match?',
      'Both can stay, around the best answer for the middle.',
      'If not, drop one end. Solve by stretch length, or notice that it is the longest thing the text shares with its own reverse.',
    ],
    approach:
      'Work on stretches: matching ends add two, otherwise take the better stretch without one end. The shortcut is the shared subsequence of the text and its reverse.',
    cost: ['O(n²)', 'O(n)'],
  }),
  problem({
    title: 'Split the bill evenly',
    level: 'Medium',
    pattern,
    say: 'Return whether items can be split between two people so that both pay the same total. Items cannot be cut.',
    limits: ['1 ≤ items.length ≤ 200', '1 ≤ items[i] ≤ 100'],
    sig: 'splitEvenly(items: int[]) -> bool',
    samples: [[[[1, 5, 11, 5]], '11 and 1 + 5 + 5.'], [[[1, 2, 3, 5]]]],
    edges: [[[1]], [[2, 2]], [[1, 1, 1]]],
    random: (r, n) => [r.ints(one(n), 1, 9)],
    scale: (n) => [
      seq(n, (i) => 1 + noise(i, 100)).map((x, i, a) =>
        i ? x : x + (sum(a) % 2 ? (x < 100 ? 1 : -1) : 0),
      ),
    ],
    maxN: 200,
    solve: (a) => {
      const t = sum(a);
      if (t % 2) return false;
      const d = new Array(t / 2 + 1).fill(false);
      d[0] = true;
      for (const x of a) for (let s = t / 2; s >= x; s--) d[s] ||= d[s - x];
      return d.at(-1);
    },
    brute: (a) => subsets(a).some((s) => sum(s) * 2 === sum(a)),
    hints: [
      'What must each person pay?',
      'Exactly half of the total, so an odd total fails at once.',
      'Track which sums you can reach. For each item, sum s becomes possible if s − item was. Go from high to low so an item is used only once.',
    ],
    approach:
      'It becomes "can some items add up to half?". A list of reachable sums answers it. Looping upward by mistake would let one item count many times.',
    cost: ['O(n · total)', 'O(total)'],
  }),
  problem({
    title: 'Plus or minus',
    level: 'Medium',
    pattern,
    say: 'Put a `+` or a `−` in front of every number and add them up. Return how many ways give exactly `target`.',
    limits: ['1 ≤ numbers.length ≤ 25', '0 ≤ numbers[i] ≤ 100', '−2,500 ≤ target ≤ 2,500'],
    sig: 'plusOrMinus(numbers: int[], target: int) -> int',
    samples: [[[[1, 1, 1, 1, 1], 3]]],
    edges: [
      [[1], 1],
      [[1], 2],
      [[0, 0], 0],
    ],
    random: (r, n) => [r.ints(Math.min(one(n), 20), 0, 4), r.int(-6, 6)],
    scale: (n) => [new Array(n).fill(1), n % 2],
    maxN: 25,
    solve: (a, t) => {
      let d = new Map([[0, 1]]);
      for (const x of a) {
        const e = new Map();
        for (const [s, c] of d) for (const y of [s + x, s - x]) e.set(y, (e.get(y) ?? 0) + c);
        d = e;
      }
      return d.get(t) ?? 0;
    },
    brute: (a, t) => {
      const go = (i, s) =>
        i === a.length ? Number(s === t) : go(i + 1, s + a[i]) + go(i + 1, s - a[i]);
      return go(0, 0);
    },
    hints: [
      'Trying all signs takes 2ⁿ steps. How many different sums can there really be?',
      'Not many, because the numbers are small. Group equal sums together.',
      'Keep a map from sum to number of ways. For each number, move every count to sum + x and sum − x.',
    ],
    approach:
      'Different choices often reach the same sum, so count ways for each sum. A zero can take either sign, so it doubles the count, and the map does that by itself.',
    cost: ['O(n · sums)', 'O(sums)'],
  }),
  problem({
    title: 'Ways to pay',
    level: 'Medium',
    pattern,
    say: 'You have unlimited coins of each value. Return how many different **combinations** make exactly `amount`. The order does not matter.',
    limits: [
      '1 ≤ coins.length ≤ 50, all different',
      '1 ≤ coins[i] ≤ 1,000',
      '0 ≤ amount ≤ 2,000',
      'The answer fits in a 32-bit integer',
    ],
    sig: 'waysToPay(coins: int[], amount: int) -> int',
    samples: [[[[1, 2, 5], 5], '5, 2+2+1, 2+1+1+1, 1+1+1+1+1.'], [[[2], 3]]],
    edges: [
      [[3], 0],
      [[1], 1],
    ],
    random: (r) => [[...new Set(r.ints(r.int(1, 4), 1, 6))], r.int(0, 15)],
    scale: (n) => [[1, 2, 5, 10], n],
    maxN: 2000,
    solve: (c, t) => {
      const d = new Array(t + 1).fill(0);
      d[0] = 1;
      for (const x of c) for (let s = x; s <= t; s++) d[s] += d[s - x];
      return d[t];
    },
    brute: (c, t) => {
      const go = (i, left) =>
        left === 0 ? 1 : left < 0 || i === c.length ? 0 : go(i, left - c[i]) + go(i + 1, left);
      return go(0, t);
    },
    hints: [
      '1 + 2 and 2 + 1 must count once. How can you force an order?',
      'Use the coins one kind at a time.',
      'For each coin, go through the amounts upward and add ways[s − coin] to ways[s]. The coin loop must be on the outside.',
    ],
    approach:
      'With coins on the outside, each combination is built in one fixed order. Swapping the loops would count every ordering separately.',
    cost: ['O(coins · amount)', 'O(amount)'],
  }),
  problem({
    title: 'Tiles from squares',
    level: 'Medium',
    pattern,
    say: 'Return the smallest count of square numbers (1, 4, 9, 16 and so on) that add up to `n`. Squares can be used more than once.',
    limits: ['1 ≤ n ≤ 10,000'],
    sig: 'fewestSquares(n: int) -> int',
    samples: [
      [[12], '4 + 4 + 4.'],
      [[13], '4 + 9.'],
    ],
    edges: [[1], [4], [7]],
    random: (r) => [r.int(1, 40)],
    scale: (n) => [n],
    maxN: 10_000,
    growth: 1.5,
    solve: (n) => {
      const d = [0];
      for (let i = 1; i <= n; i++) {
        d[i] = i;
        for (let k = 1; k * k <= i; k++) d[i] = Math.min(d[i], d[i - k * k] + 1);
      }
      return d[n];
    },
    brute: (n) => {
      let l = new Set([n]);
      for (let c = 0; ; c++) {
        if (l.has(0)) return c;
        const m = new Set();
        for (const x of l) for (let k = 1; k * k <= x; k++) m.add(x - k * k);
        l = m;
      }
    },
    hints: [
      'Always taking the largest square fails for 12. What else could the last square be?',
      'Any square up to n. What is left after it?',
      'fewest(n) = 1 + the smallest fewest(n − k²). Build it up from 0.',
    ],
    approach:
      'This is making change with square coins. Try every possible last square and keep the best. The answer is never more than 4, which is a famous theorem.',
    cost: ['O(n · √n)', 'O(n)'],
  }),
  problem({
    title: 'Biggest chain reaction',
    level: 'Medium',
    pattern,
    say: 'Return the largest product of any non-empty unbroken stretch of numbers. Numbers may be negative or zero.',
    limits: [
      '1 ≤ factors.length ≤ 50,000',
      '−10 ≤ factors[i] ≤ 10',
      'Every stretch has a product that fits in a 32-bit integer',
    ],
    sig: 'biggestReaction(factors: int[]) -> int',
    samples: [[[[2, 3, -2, 4]]], [[[-2, 3, -4]], 'Two negatives make 24.']],
    edges: [[[-2]], [[0, 2]], [[-2, 0, -1]]],
    random: (r, n) => [r.ints(one(n), -3, 3).map((x, i) => (i % 9 === 8 ? 0 : x))],
    scale: (n) => [seq(n, (i) => (i % 3 ? 1 : -1))],
    maxN: 50_000,
    solve: (a) => {
      let hi = 1;
      let lo = 1;
      let best = -Infinity;
      for (const x of a) {
        [hi, lo] = [Math.max(x, hi * x, lo * x), Math.min(x, hi * x, lo * x)];
        best = Math.max(best, hi);
      }
      return best + 0;
    },
    brute: (a) =>
      Math.max(...spans(a.length).map(([i, j]) => a.slice(i, j).reduce((x, y) => x * y, 1))) + 0,
    hints: [
      'The method for the largest sum breaks here. Which number breaks it?',
      'A negative turns the smallest product into the largest.',
      'Keep both the largest and the smallest product ending here. Each new value can start fresh or extend either one.',
    ],
    approach:
      'A very negative product is one negative number away from being the best, so carry both extremes. A zero resets both by itself.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Largest picnic blanket',
    level: 'Medium',
    pattern,
    say: 'In a field `1` is dry and `0` is wet. Return the **area** of the largest square that is all dry.',
    limits: ['1 ≤ rows, columns ≤ 400'],
    sig: 'picnicBlanket(field: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 0, 1, 1],
            [1, 1, 1, 1],
            [0, 1, 1, 1],
          ],
        ],
        'A 2 by 2 square.',
      ],
    ],
    edges: [
      [[[0]]],
      [[[1]]],
      [
        [
          [1, 1],
          [1, 1],
        ],
      ],
    ],
    random: (r, n) => [
      grid(r, Math.min(20, one(n)), r.int(1, 8), 0, 3).map((x) => x.map((v) => (v ? 1 : 0))),
    ],
    scale: (n) => [seq(n, () => new Array(n).fill(1))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      let best = 0;
      let p = new Array(g[0].length + 1).fill(0);
      for (const r of g) {
        const q = [0];
        r.forEach((x, j) => {
          q.push(x ? 1 + Math.min(p[j], p[j + 1], q[j]) : 0);
          best = Math.max(best, q[j + 1]);
        });
        p = q;
      }
      return best * best;
    },
    brute: (g) => {
      let best = 0;
      g.forEach((r, i) => {
        r.forEach((_, j) => {
          for (let k = 1; i + k <= g.length && j + k <= r.length; k++)
            if (g.slice(i, i + k).every((q) => q.slice(j, j + k).every((x) => x)))
              best = Math.max(best, k * k);
        });
      });
      return best;
    },
    hints: [
      'Ask for the largest dry square whose **bottom-right corner** is this cell.',
      'Which neighbours limit it?',
      'Above, left and diagonal. The side is 1 plus the smallest of those three, or 0 on a wet cell.',
    ],
    approach:
      'A square of side k ending here needs squares of side k − 1 above, to the left and on the diagonal. The smallest of those sets the limit.',
    cost: ['O(rows · columns)', 'O(columns)'],
  }),
  problem({
    title: 'Trade with a rest day',
    level: 'Medium',
    pattern,
    say: 'Trade one card as often as you like, holding at most one. After selling, you must rest for **one day** before buying again. Return the largest profit.',
    limits: ['1 ≤ prices.length ≤ 50,000', '0 ≤ prices[i] ≤ 1,000'],
    sig: 'tradeWithRest(prices: int[]) -> int',
    samples: [[[[1, 2, 3, 0, 2]], 'Buy, sell, rest, buy, sell.']],
    edges: [[[1]], [[2, 1]], [[1, 2, 4]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 1000))],
    maxN: 50_000,
    solve: (a) => {
      let hold = -Infinity;
      let sold = -Infinity;
      let free = 0;
      for (const p of a)
        [hold, sold, free] = [Math.max(hold, free - p), hold + p, Math.max(free, sold)];
      return Math.max(free, sold);
    },
    brute: (a) => {
      const go = (i) => {
        let best = 0;
        for (let b = i; b < a.length; b++)
          for (let s = b + 1; s < a.length; s++)
            if (a[s] > a[b]) best = Math.max(best, a[s] - a[b] + go(s + 2));
        return best;
      };
      return go(0);
    },
    hints: [
      'What situations can you be in at the end of a day?',
      'Holding a card, just sold, or free to buy.',
      'Write how each state is reached from the day before. You can only buy from "free", and "just sold" turns into "free" a day later.',
    ],
    approach:
      'Three states and a few arrows between them describe the whole game. Update all of them at once from the values of the day before.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'A limited number of trades',
    level: 'Hard',
    pattern,
    say: 'You may complete at most `trades` buy-and-sell trades, holding at most one card at a time. Return the largest profit.',
    limits: ['1 ≤ prices.length ≤ 2,000', '1 ≤ trades ≤ 100', '0 ≤ prices[i] ≤ 1,000'],
    sig: 'limitedTrades(prices: int[], trades: int) -> int',
    samples: [[[[3, 2, 6, 5, 0, 3], 2], '4 and then 3.']],
    edges: [
      [[1], 1],
      [[1, 2], 5],
    ],
    random: (r, n) => [r.ints(one(n), 0, 9), r.int(1, 3)],
    scale: (n) => [seq(n, (i) => noise(i, 1000)), 100],
    maxN: 2000,
    solve: (a, k) => {
      const buy = new Array(k + 1).fill(-Infinity);
      const sell = new Array(k + 1).fill(0);
      for (const p of a)
        for (let t = 1; t <= k; t++) {
          buy[t] = Math.max(buy[t], sell[t - 1] - p);
          sell[t] = Math.max(sell[t], buy[t] + p);
        }
      return sell[k];
    },
    brute: (a, k) => {
      const go = (i, left) => {
        let best = 0;
        if (left)
          for (let b = i; b < a.length; b++)
            for (let s = b + 1; s < a.length; s++)
              if (a[s] > a[b]) best = Math.max(best, a[s] - a[b] + go(s, left - 1));
        return best;
      };
      return go(0, k);
    },
    hints: [
      'Solve it for one trade first. What two numbers do you carry?',
      'The best balance while holding, and the best after selling.',
      'Keep those two for every trade number. Buying for trade t starts from the profit after trade t − 1.',
    ],
    approach:
      '`buy[t]` and `sell[t]` are the best balances while holding, and after finishing, trade `t`. Each day improves them in order. With more trades than half the days, the limit no longer matters.',
    cost: ['O(n · trades)', 'O(trades)'],
  }),
  problem({
    title: 'Hidden word count',
    level: 'Hard',
    pattern,
    say: 'Return how many ways you can delete letters from `text` to leave exactly `word`, modulo 1,000,000,007. Choosing different positions counts as a different way.',
    limits: ['1 ≤ text.length, word.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'hiddenWordCount(text: string, word: string) -> int',
    samples: [[['rabbbit', 'rabbit']], [['abc', 'x']]],
    edges: [
      ['a', 'a'],
      ['aaa', 'a'],
      ['a', 'aa'],
    ],
    random: (r, n) => [r.text(one(n), 'ab'), r.text(r.int(1, 3), 'ab')],
    scale: (n) => ['ab'.repeat(n >> 1), 'ab'.repeat(n >> 2)],
    maxN: 1000,
    growth: 2,
    solve: (s, t) => {
      const d = new Array(t.length + 1).fill(0);
      d[0] = 1;
      for (const c of s)
        for (let j = t.length; j > 0; j--) if (t[j - 1] === c) d[j] = (d[j] + d[j - 1]) % M;
      return d.at(-1);
    },
    brute: (s, t) => subsets([...s]).filter((x) => x.join('') === t).length % M,
    hints: [
      'Read the text letter by letter. What can each letter do?',
      'If it matches a letter of the word, it can fill that place, or be skipped.',
      'ways[j] is the number of ways to have built the first j letters. On a match add ways[j − 1]. Go from the end so a letter is used once.',
    ],
    approach:
      'One array over the word is enough. Each text letter extends every partial word that is waiting for it. Updating from right to left stops one letter filling two places.',
    cost: ['O(n · m)', 'O(m)'],
  }),
  problem({
    title: 'Two tapes woven together',
    level: 'Medium',
    pattern,
    say: 'Return whether `mix` can be made by weaving `a` and `b` together, using all their letters and keeping the order of each.',
    limits: [
      '0 ≤ a.length, b.length ≤ 500',
      '0 ≤ mix.length ≤ 1,000',
      'Lowercase English letters only',
    ],
    sig: 'isWoven(a: string, b: string, mix: string) -> bool',
    samples: [[['aabcc', 'dbbca', 'aadbbcbcac']], [['ab', 'cd', 'adbc']]],
    edges: [
      ['', '', ''],
      ['a', '', 'a'],
      ['a', 'b', 'a'],
    ],
    random: (r, n) => {
      const [a, b] = [r.text(n, 'ab'), r.text(r.int(0, n), 'ab')];
      let m = '';
      let [i, j] = [0, 0];
      while (i < a.length || j < b.length)
        m += j === b.length || (i < a.length && r.int(0, 1)) ? a[i++] : b[j++];
      return [a, b, r.int(0, 2) ? m : r.shuffle([...m]).join('')];
    },
    scale: (n) => ['a'.repeat(n), 'a'.repeat(n), `${'a'.repeat(2 * n - 1)}b`],
    maxN: 500,
    growth: 2,
    solve: (a, b, m) => {
      if (a.length + b.length !== m.length) return false;
      const d = [];
      for (let i = 0; i <= a.length; i++)
        for (let j = 0; j <= b.length; j++)
          d[j] =
            i + j === 0 ||
            (i > 0 && d[j] && a[i - 1] === m[i + j - 1]) ||
            (j > 0 && d[j - 1] && b[j - 1] === m[i + j - 1]);
      return d[b.length];
    },
    brute: (a, b, m) => {
      const go = (x, y, z) =>
        !z
          ? !x && !y
          : (x[0] === z[0] && x !== '' && go(x.slice(1), y, z.slice(1))) ||
            (y[0] === z[0] && y !== '' && go(x, y.slice(1), z.slice(1)));
      return go(a, b, m);
    },
    hints: [
      'With two pointers, what do you do when both tapes offer the letter you need?',
      'You cannot know, so remember both options.',
      'Let ok[i][j] mean that the first i of a and the first j of b can make the first i + j of the mix. It comes from the cell above or to the left.',
    ],
    approach:
      'The position in the mix is always `i + j`, so only two numbers describe the state. Check the lengths first. A greedy choice fails as soon as both tapes have the same letter next.',
    cost: ['O(n · m)', 'O(m)'],
  }),
  problem({
    title: 'Take a number, lose its neighbours',
    level: 'Medium',
    pattern,
    say: 'Pick a number from the list to earn its value. Every copy of that number **minus one** and **plus one** disappears. Keep picking until nothing is left. Return the most you can earn.',
    limits: ['1 ≤ numbers.length ≤ 20,000', '1 ≤ numbers[i] ≤ 10,000'],
    sig: 'takeNumbers(numbers: int[]) -> int',
    samples: [[[[2, 2, 3, 3, 3, 4]], 'Take the 3s.'], [[[3, 4, 2]]]],
    edges: [[[1]], [[1, 1]], [[1, 3]]],
    random: (r, n) => [r.ints(one(n), 1, 9)],
    scale: (n) => [seq(n, (i) => 1 + noise(i, 10_000))],
    maxN: 20_000,
    solve: (a) => {
      const w = new Array(10_001).fill(0);
      for (const x of a) w[x] += x;
      return row(w);
    },
    brute: (a) =>
      Math.max(
        ...subsets([...new Set(a)])
          .filter((s) => s.every((x) => !s.includes(x + 1)))
          .map((s) => sum(a.filter((x) => s.includes(x)))),
      ),
    hints: [
      'Once you take a 3, is there any reason not to take all the 3s?',
      'No. So for each value you take all or none. What rules out a value?',
      'Taking a value next to it. Add up the worth of each value, and you have the row of fruit trees.',
    ],
    approach:
      'Sum each value into a slot. Neighbouring slots cannot both be used, which is the "no two neighbours" problem you may already know.',
    cost: ['O(n + max)', 'O(max)'],
  }),
  problem({
    title: 'Stepping stones',
    level: 'Medium',
    pattern: 'Greedy',
    say: 'From stone `i` you can jump forward up to `reach[i]` stones. Start on stone 0. Return whether you can get to the last stone.',
    limits: ['1 ≤ reach.length ≤ 200,000', '0 ≤ reach[i] ≤ 100,000'],
    sig: 'canCross(reach: int[]) -> bool',
    samples: [[[[2, 3, 1, 1, 4]]], [[[3, 2, 1, 0, 4]], 'You always get stuck on stone 3.']],
    edges: [[[0]], [[1, 0]], [[0, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 3)],
    scale: (n) => [new Array(n).fill(1)],
    maxN: 200_000,
    solve: (a) => {
      let far = 0;
      for (let i = 0; i < a.length; i++) {
        if (i > far) return false;
        far = Math.max(far, i + a[i]);
      }
      return true;
    },
    brute: (a) => {
      const go = (i) => i >= a.length - 1 || seq(a[i], (k) => i + k + 1).some(go);
      return go(0);
    },
    hints: [
      'Do you need to know the exact jumps?',
      'Only how far you could possibly be.',
      'Walk along, keeping the furthest stone reachable. If you ever stand beyond it, you could not have got there.',
    ],
    approach:
      'Every stone up to the furthest reachable one can be reached, so a single number describes everything. Fail when the position passes it.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Fewest jumps',
    level: 'Medium',
    pattern: 'Greedy',
    say: 'The same stones, and this time the last one can always be reached. Return the fewest jumps needed to get there from stone 0.',
    limits: ['1 ≤ reach.length ≤ 200,000', '0 ≤ reach[i] ≤ 1,000', 'The last stone can be reached'],
    sig: 'fewestJumps(reach: int[]) -> int',
    samples: [[[[2, 3, 1, 1, 4]], '0 to 1 to 4.']],
    edges: [[[0]], [[1, 0]], [[3, 1, 1, 1]]],
    random: (r, n) => [r.ints(one(n), 1, 4)],
    scale: (n) => [new Array(n).fill(1)],
    maxN: 200_000,
    solve: (a) => {
      let jumps = 0;
      let end = 0;
      let far = 0;
      for (let i = 0; i < a.length - 1; i++) {
        far = Math.max(far, i + a[i]);
        if (i === end) {
          jumps++;
          end = far;
        }
      }
      return jumps;
    },
    brute: (a) => {
      const d = new Array(a.length).fill(Infinity);
      d[0] = 0;
      a.forEach((x, i) => {
        for (let k = 1; k <= x && i + k < a.length; k++) d[i + k] = Math.min(d[i + k], d[i] + 1);
      });
      return d.at(-1);
    },
    hints: [
      'Which stones can you reach with one jump? And with two?',
      'Each set of stones is an unbroken range that starts where the last one ended.',
      'Walk through the current range and note the furthest stone it reaches. At the end of the range, count one jump and begin the next.',
    ],
    approach:
      'It is a breadth-first search in which every level is a range, so no queue is needed. Stop before the last stone, or you may count one jump too many.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Bursting balloons for points',
    level: 'Hard',
    pattern,
    say: 'Bursting balloon `i` earns `left × value × right`, using the nearest balloons **still there** on each side, or 1 if there is none. Return the most points from bursting them all.',
    limits: [
      '1 ≤ balloons.length ≤ 120',
      '0 ≤ balloons[i] ≤ 100',
      'The answer fits in a 32-bit integer',
    ],
    sig: 'burstForPoints(balloons: int[]) -> int',
    samples: [[[[3, 1, 5, 8]], '15, then 120, then 24, then 8.']],
    edges: [[[5]], [[1, 5]], [[0, 0]]],
    random: (r, n) => [r.ints(Math.min(few(r, n, 7), 40), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 101))],
    maxN: 120,
    growth: 3,
    solve: (b) => {
      const a = [1, ...b, 1];
      const n = a.length;
      const d = seq(n, () => new Array(n).fill(0));
      for (let w = 2; w < n; w++)
        for (let l = 0; l + w < n; l++) {
          const r = l + w;
          for (let k = l + 1; k < r; k++)
            d[l][r] = Math.max(d[l][r], d[l][k] + d[k][r] + a[l] * a[k] * a[r]);
        }
      return d[0][n - 1];
    },
    brute: (b) => {
      const go = (a) =>
        a.length
          ? Math.max(
              ...a.map(
                (x, i) => (a[i - 1] ?? 1) * x * (a[i + 1] ?? 1) + go(a.filter((_, j) => j !== i)),
              ),
            )
          : 0;
      return go(b);
    },
    hints: [
      'Choosing the first balloon to burst mixes the two sides together. What if you chose something else?',
      'Choose the **last** one to burst in a stretch. Its neighbours are then known.',
      'best(l, r) covers what lies strictly between l and r. For each k as the last one, add both sides and a[l] × a[k] × a[r]. Solve short stretches first.',
    ],
    approach:
      'When balloon `k` goes last between `l` and `r`, the two sides no longer affect each other and its neighbours are exactly `l` and `r`. Put a 1 at both ends to avoid special cases.',
    cost: ['O(n³)', 'O(n²)'],
  }),
  problem({
    title: 'Cut into mirrors',
    level: 'Hard',
    pattern,
    say: 'Cut `ribbon` so that every piece reads the same in both directions. Return the fewest cuts.',
    limits: ['1 ≤ ribbon.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'mirrorCuts(ribbon: string) -> int',
    samples: [[['aab'], 'aa and b.'], [['a']]],
    edges: [['ab'], ['aba'], ['abab']],
    random: (r, n) => [r.text(one(n), 'ab')],
    scale: (n) => [`${'a'.repeat(n - 1)}b`],
    maxN: 1000,
    growth: 2,
    solve: (s) => {
      const n = s.length;
      const d = seq(n + 1, (i) => i - 1);
      for (let c = 0; c < n; c++)
        for (const w of [0, 1])
          for (let l = c, r = c + w; l >= 0 && r < n && s[l] === s[r]; l--, r++)
            d[r + 1] = Math.min(d[r + 1], d[l] + 1);
      return d[n];
    },
    brute: (s) => {
      const go = (t) => {
        if (t === flip(t)) return 0;
        let best = Infinity;
        for (let i = 1; i < t.length; i++)
          if (t.slice(0, i) === flip(t.slice(0, i))) best = Math.min(best, 1 + go(t.slice(i)));
        return best;
      };
      return go(s);
    },
    hints: [
      'Look at the last piece. What must be true of it?',
      'It is a mirror. So the cuts are one more than the best for what comes before it.',
      'Grow mirrors outward from every centre. Each one from l to r lets you improve cuts(r) using cuts(l − 1) + 1.',
    ],
    approach:
      'Growing from centres finds all mirrors without checking each piece again. Starting the count at −1 for the empty ribbon means a whole mirror needs 0 cuts.',
    cost: ['O(n²)', 'O(n)'],
  }),
  problem({
    title: 'Patterns with wildcards',
    level: 'Hard',
    pattern,
    say: 'In `pattern`, `?` matches any one letter and `*` matches any number of letters, including none. Return whether the pattern matches the **whole** text.',
    limits: [
      '0 ≤ text.length, pattern.length ≤ 1,000',
      'Lowercase letters, plus ? and * in the pattern',
    ],
    sig: 'wildMatch(text: string, pattern: string) -> bool',
    samples: [[['adceb', '*a*b']], [['cb', '?a']]],
    edges: [
      ['', ''],
      ['', '*'],
      ['a', ''],
      ['aa', 'a'],
    ],
    random: (r, n) => [r.text(n, 'ab'), r.text(r.int(0, Math.min(n + 1, 8)), 'ab?**')],
    scale: (n) => ['a'.repeat(n), `${'*a'.repeat((n >> 1) - 1)}*b`],
    maxN: 1000,
    growth: 2,
    solve: (s, p) => {
      let d = [true, ...new Array(s.length).fill(false)];
      for (const c of p) {
        const e = [d[0] && c === '*'];
        for (let i = 0; i < s.length; i++)
          e.push(c === '*' ? e[i] || d[i + 1] : d[i] && (c === '?' || c === s[i]));
        d = e;
      }
      return d[s.length];
    },
    brute: (s, p) => {
      const go = (i, j) =>
        j === p.length
          ? i === s.length
          : p[j] === '*'
            ? go(i, j + 1) || (i < s.length && go(i + 1, j))
            : i < s.length && (p[j] === '?' || p[j] === s[i]) && go(i + 1, j + 1);
      return go(0, 0);
    },
    hints: [
      'Only the star is hard. What two things can it do next?',
      'Match nothing and be done, or take one more letter and stay.',
      'ok[i][j] says whether the first i letters match the first j symbols. For a star, use ok[i][j − 1] or ok[i − 1][j].',
    ],
    approach:
      "The star's endless choices shrink to two: stop here, or take one more. A table over both lengths avoids repeating work. Do not forget that leading stars match an empty text.",
    cost: ['O(n · m)', 'O(n)'],
  }),
  problem({
    title: 'Nesting boxes',
    level: 'Hard',
    pattern,
    say: 'A box `[width, height]` fits in another only if **both** are strictly smaller. Boxes cannot be turned. Return the most boxes you can nest inside each other.',
    limits: ['1 ≤ boxes.length ≤ 50,000', '1 ≤ width, height ≤ 1,000,000'],
    sig: 'nestBoxes(boxes: int[][]) -> int',
    samples: [
      [
        [
          [
            [5, 4],
            [6, 4],
            [6, 7],
            [2, 3],
          ],
        ],
        '[2, 3], [5, 4], [6, 7].',
      ],
    ],
    edges: [
      [[[1, 1]]],
      [
        [
          [1, 1],
          [1, 1],
        ],
      ],
      [
        [
          [1, 2],
          [1, 3],
        ],
      ],
    ],
    random: (r, n) => [seq(one(n), () => r.ints(2, 1, 9))],
    scale: (n) => [seq(n, (i) => [1 + i, 1 + noise(i, 1_000_000)])],
    maxN: 50_000,
    solve: (b) => {
      b.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
      const t = [];
      for (const [, h] of b) {
        let l = 0;
        let r = t.length;
        while (l < r) {
          const m = (l + r) >> 1;
          if (t[m] < h) l = m + 1;
          else r = m;
        }
        t[l] = h;
      }
      return t.length;
    },
    brute: (b) => {
      const s = [...b].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      const d = [];
      s.forEach(([w, h], i) => {
        d[i] =
          1 + Math.max(0, ...s.slice(0, i).flatMap(([a, c], j) => (a < w && c < h ? [d[j]] : [])));
      });
      return Math.max(...d);
    },
    hints: [
      'Sort by width. What question is left about the heights?',
      'The longest rising run of heights, with gaps allowed. What about boxes of equal width?',
      'Put equal widths in **falling** height order, so no two of them can both be chosen. Then find the longest rising subsequence with binary search.',
    ],
    approach:
      'Sorting settles the width. Falling heights within one width stop two equally wide boxes from being counted. Then the smallest possible ending for each length gives O(n log n).',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Coin row duel',
    level: 'Medium',
    pattern,
    say: 'Two players take turns taking a coin from either end of a row. Both play perfectly. Return how many **more** points the first player gets than the second. It can be negative.',
    limits: ['1 ≤ coins.length ≤ 500', '0 ≤ coins[i] ≤ 10,000'],
    sig: 'coinDuel(coins: int[]) -> int',
    samples: [
      [[[1, 5, 2]], 'The first player ends with 3 and the second with 5.'],
      [[[1, 5, 233, 7]]],
    ],
    edges: [[[7]], [[1, 2]], [[2, 2]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 10_000))],
    maxN: 500,
    growth: 2,
    solve: (a) => {
      const d = [...a];
      for (let w = 1; w < a.length; w++)
        for (let i = 0; i + w < a.length; i++) d[i] = Math.max(a[i] - d[i + 1], a[i + w] - d[i]);
      return d[0];
    },
    brute: (a) => {
      const go = (l, me, x, y) => {
        if (!l.length) return x - y;
        const o = [
          [l[0], l.slice(1)],
          [l.at(-1), l.slice(0, -1)],
        ].map(([c, rest]) => (me ? go(rest, false, x + c, y) : go(rest, true, x, y + c)));
        return me ? Math.max(...o) : Math.min(...o);
      };
      return go(a, true, 0, 0);
    },
    hints: [
      'Taking the larger end is not always best. What matters after you take a coin?',
      'How well the other player does with what is left.',
      'lead(l, r) is the best lead for whoever moves. Taking the left coin gives a[l] − lead(l + 1, r). Do the same for the right and take the larger.',
    ],
    approach:
      'Track one number, the lead of the player to move. After your turn the other player is in the same position, so their lead is subtracted from yours. Fill in short rows first.',
    cost: ['O(n²)', 'O(n)'],
  }),
  problem({
    title: 'Hopping knight on a keypad',
    level: 'Medium',
    pattern,
    say: 'A phone keypad has rows `1 2 3`, `4 5 6`, `7 8 9`, and `0` below the 8. A chess knight starts on any digit and hops from digit to digit, dialling each one it stands on. Return how many different numbers of `length` digits it can dial, modulo 1,000,000,007.',
    limits: ['1 ≤ length ≤ 5,000'],
    sig: 'knightNumbers(length: int) -> int',
    samples: [[[1]], [[2]]],
    edges: [[3], [4]],
    random: (r) => [r.int(1, 8)],
    scale: (n) => [n],
    maxN: 5000,
    solve: (n) => {
      const go = [[4, 6], [6, 8], [7, 9], [4, 8], [0, 3, 9], [], [0, 1, 7], [2, 6], [1, 3], [2, 4]];
      let d = new Array(10).fill(1);
      for (let i = 1; i < n; i++) d = go.map((l) => l.reduce((c, x) => (c + d[x]) % M, 0));
      return sum(d) % M;
    },
    brute: (n) => {
      const at = [[3, 1], ...seq(9, (i) => [Math.floor(i / 3), i % 3])];
      const go = (x, left) =>
        left
          ? at.reduce(
              (c, [a, b], y) =>
                c + (Math.abs((a - at[x][0]) * (b - at[x][1])) === 2 ? go(y, left - 1) : 0),
              0,
            )
          : 1;
      return sum(seq(10, (x) => go(x, n - 1))) % M;
    },
    hints: [
      'Write down where the knight can go from each digit. What do you notice about 5?',
      'It leads nowhere. How many numbers of length 2 start on a given digit?',
      'The number of ways from a digit is the sum over the digits it can hop to, with one digit less to dial. Keep ten counts and update them `length − 1` times.',
    ],
    approach:
      'Only the current digit and the remaining length matter, so ten counters are enough. Update all of them from the previous round and take the remainder as you go.',
    cost: ['O(length)', 'O(1)'],
  }),
];
