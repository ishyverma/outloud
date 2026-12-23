// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { byList, Heap, letters, noise, one, perms, seq, spans, subsets, sum, up } from './kit.ts';

const search = 'Binary search';
const intervals = 'Intervals';
const heaps = 'Heaps';
/** Smallest x in [lo, hi] that passes a check which turns true and stays true. */
const first = (lo, hi, ok) => {
  while (lo < hi) {
    const m = Math.floor((lo + hi) / 2);
    if (ok(m)) hi = m;
    else lo = m + 1;
  }
  return lo;
};
const scan = (lo, ok) => {
  let x = lo;
  while (!ok(x)) x++;
  return x;
};
const pairs = (r, n, top, gap) =>
  seq(n, () => {
    const a = r.int(0, top);
    return [a, a + r.int(gap, 5)];
  });

export default [
  problem({
    title: 'Find the page',
    level: 'Easy',
    pattern: search,
    say: 'A sorted list holds page numbers, all different. Return the position of `page`, or −1 if it is missing. Look at as few pages as you can.',
    limits: ['1 ≤ pages.length ≤ 200,000', '−1,000,000 ≤ pages[i], page ≤ 1,000,000'],
    sig: 'findPage(pages: int[], page: int) -> int',
    samples: [[[[-1, 0, 3, 5, 9], 9]], [[[1, 4], 2]]],
    edges: [
      [[1], 1],
      [[1], 0],
      [[1, 2], 2],
    ],
    random: (r, n) => [[...new Set(r.ints(one(n), -9, 9))].sort(up), r.int(-10, 10)],
    scale: (n) => [seq(n, (i) => i * 2), 1],
    maxN: 200_000,
    growth: 0,
    solve: (a, x) => {
      let l = 0;
      let h = a.length - 1;
      while (l <= h) {
        const m = (l + h) >> 1;
        if (a[m] === x) return m;
        if (a[m] < x) l = m + 1;
        else h = m - 1;
      }
      return -1;
    },
    brute: (a, x) => a.indexOf(x),
    hints: [
      'Open the book in the middle. What do you learn?',
      'Half of the pages can be ruled out at once.',
      'Keep a low and a high bound. Compare the middle and move one bound just past it, until they cross.',
    ],
    approach:
      'Each look halves the range. The usual bugs are a loop that never ends, because a bound was set to the middle instead of just past it, and stopping before a range of one page is checked.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Where the block begins and ends',
    level: 'Medium',
    pattern: search,
    say: 'House numbers are sorted, with repeats. Return the first and last position of `house` as `[first, last]`, or `[-1, -1]` if it is missing. Use logarithmic time.',
    limits: ['0 ≤ houses.length ≤ 200,000', '−1,000,000 ≤ houses[i], house ≤ 1,000,000'],
    sig: 'blockRange(houses: int[], house: int) -> int[]',
    samples: [[[[5, 7, 7, 8, 8, 10], 8]], [[[], 1]]],
    edges: [
      [[1], 1],
      [[2, 2, 2], 2],
      [[1, 3], 2],
    ],
    random: (r, n) => [r.ints(n, 0, 5).sort(up), r.int(0, 6)],
    scale: (n) => [new Array(n).fill(4), 4],
    maxN: 200_000,
    growth: 0,
    solve: (a, x) => {
      const l = first(0, a.length, (i) => i === a.length || a[i] >= x);
      return a[l] === x ? [l, first(l, a.length, (i) => i === a.length || a[i] > x) - 1] : [-1, -1];
    },
    brute: (a, x) => [a.indexOf(x), a.lastIndexOf(x)],
    hints: [
      'Finding any match and walking outward is slow when everything matches.',
      'Can you search for the first number that is not smaller than `house`?',
      'Do it twice: the first position ≥ house, and the first position > house, minus one.',
    ],
    approach:
      'Both ends are the same question: where does a condition first become true? Write that search once and use it with `≥` and `>`.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Square garden',
    level: 'Easy',
    pattern: search,
    say: 'You have `tiles` square tiles. Return the side of the largest square garden you can pave. Do not use a square root function.',
    limits: ['0 ≤ tiles ≤ 2,147,483,647'],
    sig: 'gardenSide(tiles: int) -> int',
    samples: [[[8], '3 × 3 needs 9.'], [[16]]],
    edges: [[0], [1], [2], [2147395600]],
    random: (r) => [r.int(0, 2000)],
    scale: (n) => [2_147_483_647 - n],
    maxN: 100,
    solve: (x) => first(0, 46_341, (m) => m * m > x) - 1,
    brute: (x) => scan(0, (m) => (m + 1) * (m + 1) > x),
    hints: [
      'You could try 1, 2, 3 and so on. What do you know once one side is too large?',
      'All larger ones are too large as well.',
      'Search the range 0 to 46,340. Use a wider number type or division, because the square can overflow.',
    ],
    approach:
      '"Does a side of m fit?" is true up to a point and false afterwards, which is exactly what binary search needs. Compare `m` with `tiles / m` if your type cannot hold the square.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Top of the only hill',
    level: 'Medium',
    pattern: search,
    say: 'Heights along a path rise strictly to one summit and then fall strictly. Either side may be missing. Return the position of the summit in logarithmic time.',
    limits: ['1 ≤ heights.length ≤ 200,000', '−1,000,000 ≤ heights[i] ≤ 1,000,000'],
    sig: 'summit(heights: int[]) -> int',
    samples: [[[[1, 4, 9, 7, 2]]], [[[5, 3]], 'It starts at the top.']],
    edges: [[[1]], [[1, 2]], [[1, 3, 2]]],
    random: (r, n) => {
      const a = [...new Set(r.ints(one(n), 0, 50))].sort(up);
      const top = a.pop();
      const l = a.filter((_, i) => (i * 7) % 3 > 0);
      return [[...l, top, ...a.filter((x) => !l.includes(x)).reverse()]];
    },
    scale: (n) => [seq(n, (i) => (i < n / 3 ? 3 * i : n - i))],
    maxN: 200_000,
    growth: 0,
    solve: (a) => first(0, a.length - 1, (i) => a[i] > a[i + 1]),
    brute: (a) => a.indexOf(Math.max(...a)),
    hints: [
      'Stand anywhere on the path. How can you tell which way is up?',
      'Compare with your neighbour.',
      'If the next height is larger, the summit is to the right. Otherwise it is here or to the left.',
    ],
    approach:
      '"Is the next step downhill?" is false before the summit and true from the summit on. Binary search finds the first true.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Where the shelf was split',
    level: 'Medium',
    pattern: search,
    say: 'A sorted shelf of different numbers was cut at some point, and the two parts swapped. Return the smallest number, in logarithmic time. The cut may have changed nothing.',
    limits: ['1 ≤ shelf.length ≤ 200,000', '−1,000,000 ≤ shelf[i] ≤ 1,000,000'],
    sig: 'smallestAfterSplit(shelf: int[]) -> int',
    samples: [[[[4, 5, 6, 1, 2]]], [[[1, 2, 3]]]],
    edges: [[[1]], [[2, 1]], [[3, 1, 2]]],
    random: (r, n) => {
      const a = [...new Set(r.ints(one(n), -20, 20))].sort(up);
      const k = r.int(0, a.length - 1);
      return [[...a.slice(k), ...a.slice(0, k)]];
    },
    scale: (n) => [seq(n, (i) => (i + (n >> 2)) % n)],
    maxN: 200_000,
    growth: 0,
    solve: (a) => a[first(0, a.length - 1, (i) => a[i] <= a.at(-1))],
    brute: (a) => Math.min(...a),
    hints: [
      'Compare a number with the last one on the shelf. What does it say about where you are?',
      'Numbers before the cut are all larger than the last number.',
      'Search for the first number that is not larger than the last.',
    ],
    approach:
      'Comparing with the last number splits the shelf cleanly: larger before the cut, smaller or equal after it. Comparing with the first number fails when the shelf was not cut.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Seat in a sorted theatre',
    level: 'Medium',
    pattern: search,
    say: 'Seat numbers rise along each row and down each column. Return whether `seat` exists. Aim to look at no more than rows + columns seats.',
    limits: ['1 ≤ rows, columns ≤ 400', '−1,000,000 ≤ value ≤ 1,000,000'],
    sig: 'seatExists(theatre: int[][], seat: int) -> bool',
    samples: [
      [
        [
          [
            [1, 4, 7],
            [2, 5, 8],
            [3, 6, 9],
          ],
          6,
        ],
      ],
      [
        [
          [
            [1, 3],
            [2, 5],
          ],
          4,
        ],
      ],
    ],
    edges: [
      [[[1]], 1],
      [[[1]], 2],
    ],
    random: (r, n) => {
      const h = Math.min(20, one(n));
      const w = r.int(1, 6);
      const g = seq(h, () => new Array(w).fill(0));
      for (let i = 0; i < h; i++)
        for (let j = 0; j < w; j++)
          g[i][j] = Math.max(i ? g[i - 1][j] : 0, j ? g[i][j - 1] : 0) + r.int(1, 3);
      return [g, r.int(1, 25)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => 2 * (i + j))), 2 * n - 1],
    maxN: 400,
    solve: (g, x) => {
      let i = 0;
      let j = g[0].length - 1;
      while (i < g.length && j >= 0) {
        if (g[i][j] === x) return true;
        if (g[i][j] < x) i++;
        else j--;
      }
      return false;
    },
    brute: (g, x) => g.flat().includes(x),
    hints: [
      'From the top-left corner, both directions increase. Is there a corner where they differ?',
      'From the top right, left is smaller and down is larger.',
      'Start there. Too large, move left. Too small, move down.',
    ],
    approach:
      'At the top-right corner one comparison removes a whole row or a whole column. At most rows + columns steps are needed.',
    cost: ['O(rows + columns)', 'O(1)'],
  }),
  problem({
    title: 'Middle of two exams',
    level: 'Hard',
    pattern: search,
    say: 'Two classes have sorted exam scores. Return **twice** the median of all scores together, so the answer is a whole number. With an even count, that is the sum of the two middle scores.\n\nAim for logarithmic time.',
    limits: [
      '0 ≤ length of each ≤ 100,000, and at least one score in total',
      '−1,000,000 ≤ score ≤ 1,000,000',
    ],
    sig: 'doubleMedian(a: int[], b: int[]) -> int',
    samples: [
      [[[1, 3], [2]], 'The median is 2.'],
      [
        [
          [1, 2],
          [3, 4],
        ],
        'The median is 2.5.',
      ],
    ],
    edges: [
      [[], [1]],
      [[1], []],
      [
        [1, 1],
        [1, 1],
      ],
      [[1], [2, 3, 4]],
    ],
    random: (r, n) => [r.ints(one(n), -9, 9).sort(up), r.ints(r.int(0, n), -9, 9).sort(up)],
    scale: (n) => [seq(n, (i) => i), seq(n, (i) => i + 5)],
    maxN: 100_000,
    growth: 0,
    solve: (a, b) => {
      if (a.length > b.length) [a, b] = [b, a];
      const n = a.length + b.length;
      const half = (n + 1) >> 1;
      const i = first(0, a.length, (m) => m === a.length || b[half - m - 1] <= a[m]);
      const j = half - i;
      const l = Math.max(a[i - 1] ?? -Infinity, b[j - 1] ?? -Infinity);
      return n % 2 ? 2 * l : l + Math.min(a[i] ?? Infinity, b[j] ?? Infinity);
    },
    brute: (a, b) => {
      const s = [...a, ...b].sort(up);
      const n = s.length;
      return s[(n - 1) >> 1] + s[n >> 1];
    },
    hints: [
      'Merging works in linear time. What does the median actually split?',
      'Cut both lists so the left parts together hold half the scores. When is a cut correct?',
      'When every score on the left is at most every score on the right. Search the cut in the shorter list. The other cut follows from it.',
    ],
    approach:
      'Choose how many scores the left half takes from the shorter list, and the longer list supplies the rest. Binary search for the cut where both cross comparisons hold. Treat missing neighbours as minus or plus infinity.',
    cost: ['O(log min(n, m))', 'O(1)'],
  }),
  problem({
    title: 'Slowest safe reading pace',
    level: 'Medium',
    pattern: search,
    say: 'You read at a pace of `p` pages an hour, and each hour you read from **one** book only. If a book ends early, the rest of that hour is lost. Return the smallest whole pace that finishes all books within `hours`.',
    limits: [
      '1 ≤ books.length ≤ 50,000',
      '1 ≤ books[i] ≤ 1,000,000,000',
      'books.length ≤ hours ≤ 1,000,000,000',
    ],
    sig: 'readingPace(books: int[], hours: int) -> int',
    samples: [[[[3, 6, 7, 11], 8]]],
    edges: [
      [[1], 1],
      [[10], 3],
      [[5, 5], 2],
    ],
    random: (r, n) => {
      const k = one(n);
      return [r.ints(k, 1, 30), k + r.int(0, 12)];
    },
    scale: (n) => [seq(n, (i) => 1 + noise(i, 1_000_000)), 2 * n],
    maxN: 50_000,
    solve: (a, h) =>
      first(1, 1_000_000_000, (p) => a.reduce((t, x) => t + Math.ceil(x / p), 0) <= h),
    brute: (a, h) => scan(1, (p) => sum(a.map((x) => Math.ceil(x / p))) <= h),
    hints: [
      'If a pace works, what about faster ones?',
      'They all work. So you are looking for a boundary.',
      'Binary search the pace. For each guess, add up the rounded-up hours per book and compare with the limit.',
    ],
    approach:
      'Search the answer, not the input. The check is a sum of rounded-up divisions and only improves with a faster pace. The total hours can exceed 32 bits, so add in a wider type.',
    cost: ['O(n log max)', 'O(1)'],
  }),
  problem({
    title: 'Share the chapters',
    level: 'Hard',
    pattern: search,
    say: 'Chapters must be translated in order. Split them into exactly `people` unbroken, non-empty groups so that the largest group has as few pages as possible. Return the pages in that largest group.',
    limits: ['1 ≤ people ≤ chapters.length ≤ 50,000', '0 ≤ chapters[i] ≤ 10,000'],
    sig: 'shareChapters(chapters: int[], people: int) -> int',
    samples: [[[[7, 2, 5, 10, 8], 2], '7 + 2 + 5 and 10 + 8.']],
    edges: [
      [[1], 1],
      [[1, 2, 3], 3],
      [[0, 0], 1],
    ],
    random: (r, n) => [r.ints(one(n), 0, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => noise(i, 10_000)), n >> 2],
    maxN: 50_000,
    solve: (a, k) =>
      first(Math.max(...a), sum(a), (cap) => {
        let g = 1;
        let s = 0;
        for (const x of a)
          if (s + x > cap) {
            g++;
            s = x;
          } else s += x;
        return g <= k;
      }),
    brute: (a, k) => {
      const go = (i, left) => {
        if (left === 1) return sum(a.slice(i));
        let best = Infinity;
        for (let j = i + 1; j <= a.length - left + 1; j++)
          best = Math.min(best, Math.max(sum(a.slice(i, j)), go(j, left - 1)));
        return best;
      };
      return go(0, k);
    },
    hints: [
      'Suppose nobody may get more than `cap` pages. How many people do you need?',
      'Give each person as much as fits. A larger cap never needs more people.',
      'Binary search the cap between the longest chapter and the total. Needing fewer people is fine, because groups can be split.',
    ],
    approach:
      'For a fixed cap, filling each person greedily uses the fewest people. That number only falls as the cap grows, so binary search finds the smallest cap that fits.',
    cost: ['O(n log total)', 'O(1)'],
  }),
  problem({
    title: 'Closest neighbours',
    level: 'Medium',
    pattern: search,
    say: 'House positions are sorted. Return the `count` houses closest to `me`, in increasing order. If two are equally far, prefer the smaller position.',
    limits: ['1 ≤ count ≤ houses.length ≤ 200,000', '−1,000,000 ≤ houses[i], me ≤ 1,000,000'],
    sig: 'closestHouses(houses: int[], count: int, me: int) -> int[]',
    samples: [[[[1, 2, 3, 4, 5], 4, 3]], [[[1, 2, 3], 1, 9]]],
    edges: [
      [[1], 1, 5],
      [[1, 5], 1, 3],
      [[2, 2, 3], 2, 2],
    ],
    random: (r, n) => [r.ints(one(n), -9, 9).sort(up), r.int(1, one(n)), r.int(-12, 12)],
    scale: (n) => [seq(n, (i) => i), 10, n >> 1],
    maxN: 200_000,
    growth: 0,
    solve: (a, k, x) => {
      const l = first(0, a.length - k, (i) => x - a[i] <= a[i + k] - x);
      return a.slice(l, l + k);
    },
    brute: (a, k, x) =>
      [...a]
        .sort((p, q) => Math.abs(p - x) - Math.abs(q - x) || p - q)
        .slice(0, k)
        .sort(up),
    hints: [
      'Are the chosen houses always next to each other in the list?',
      'Yes, so you only need the start of the block. When should it move right?',
      'When the house just after the block is strictly closer than the first one in it. Search for the first start where that is false.',
    ],
    approach:
      'The answer is a block of `count` houses. Compare the house entering on the right with the one leaving on the left. That comparison flips once, so binary search the start.',
    cost: ['O(log n + count)', 'O(1)'],
  }),
  problem({
    title: 'Price on that date',
    level: 'Medium',
    pattern: search,
    say: 'A shop records price changes as `[day, price]`, with days strictly increasing. For each query day, return the price in effect, meaning the latest change on or before it. Return −1 for days before the first change.',
    limits: [
      '1 ≤ changes.length, queries.length ≤ 50,000',
      '0 ≤ day ≤ 1,000,000,000',
      '1 ≤ price ≤ 1,000,000',
    ],
    sig: 'priceOn(changes: int[][], queries: int[]) -> int[]',
    samples: [
      [
        [
          [
            [1, 50],
            [4, 70],
          ],
          [0, 1, 3, 9],
        ],
      ],
    ],
    edges: [
      [[[5, 1]], [5]],
      [[[5, 1]], [4]],
    ],
    random: (r, n) => [
      [...new Set(r.ints(one(n), 0, 20))].sort(up).map((d) => [d, r.int(1, 99)]),
      r.ints(one(n), 0, 22),
    ],
    scale: (n) => [seq(n, (i) => [2 * i, 1 + (i % 100)]), seq(n, (i) => noise(i, 2 * n))],
    maxN: 50_000,
    solve: (c, q) =>
      q.map((d) => {
        const i = first(0, c.length, (m) => m === c.length || c[m][0] > d);
        return i ? c[i - 1][1] : -1;
      }),
    brute: (c, q) => q.map((d) => c.filter(([x]) => x <= d).at(-1)?.[1] ?? -1),
    hints: [
      'Which change decides the price on a day?',
      'The one just before the first change that is too late.',
      'Binary search for the first change after the day, then step back one.',
    ],
    approach:
      'Search for the first change strictly after the day. The one before it is the price in effect, and if there is none the shop had no price yet.',
    cost: ['O((n + q) log n)', 'O(1)'],
  }),
  problem({
    title: 'Kth cheapest seat',
    level: 'Medium',
    pattern: search,
    say: 'Prices never fall along a row or down a column of a square hall. Return the `k`-th smallest price, counting repeats.',
    limits: [
      '1 ≤ hall.length = hall[i].length ≤ 300',
      '1 ≤ k ≤ number of seats',
      '−1,000,000 ≤ price ≤ 1,000,000',
    ],
    sig: 'kthCheapest(hall: int[][], k: int) -> int',
    samples: [
      [
        [
          [
            [1, 5, 9],
            [10, 11, 13],
            [12, 13, 15],
          ],
          8,
        ],
      ],
    ],
    edges: [
      [[[4]], 1],
      [
        [
          [1, 1],
          [1, 1],
        ],
        3,
      ],
    ],
    random: (r, n) => {
      const k = Math.min(12, one(n >> 1));
      const g = seq(k, () => new Array(k).fill(0));
      for (let i = 0; i < k; i++)
        for (let j = 0; j < k; j++)
          g[i][j] = Math.max(i ? g[i - 1][j] : -5, j ? g[i][j - 1] : -5) + r.int(0, 3);
      return [g, r.int(1, k * k)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => i * j)), Math.ceil((n * n) / 2)],
    maxN: 300,
    solve: (g, k) =>
      first(g[0][0], g.at(-1).at(-1), (x) => {
        let c = 0;
        let j = g.length - 1;
        for (const row of g) {
          while (j >= 0 && row[j] > x) j--;
          c += j + 1;
        }
        return c >= k;
      }),
    brute: (g, k) => g.flat().sort(up)[k - 1],
    hints: [
      'Sorting every price ignores the order you were given.',
      'For a price x, can you count the seats costing at most x quickly?',
      'Walk a staircase from the top right to count them. Binary search the smallest x with at least k seats.',
    ],
    approach:
      'Binary search over prices. The count of seats at or below a price comes from one staircase walk. The smallest price whose count reaches `k` is always a real seat price.',
    cost: ['O(n log range)', 'O(1)'],
  }),
  problem({
    title: 'Sock without a partner',
    level: 'Medium',
    pattern: search,
    say: 'Sorted socks come in equal pairs, except for one single sock. Return it in logarithmic time.',
    limits: ['1 ≤ socks.length ≤ 199,999, always odd', '−1,000,000 ≤ socks[i] ≤ 1,000,000'],
    sig: 'singleSock(socks: int[]) -> int',
    samples: [[[[1, 1, 2, 3, 3]]], [[[7]]]],
    edges: [[[1, 2, 2]], [[1, 1, 2]]],
    random: (r, n) => {
      const a = seq(1 + (n >> 1), (i) => i * 2 - 5);
      const k = r.int(0, a.length - 1);
      return [a.flatMap((x, i) => (i === k ? [x] : [x, x]))];
    },
    scale: (n) => {
      const m = (n - 1) >> 1;
      return [[...seq(2 * m, (i) => i >> 1), m]];
    },
    maxN: 199_999,
    growth: 0,
    solve: (a) => a[2 * first(0, (a.length - 1) >> 1, (i) => a[2 * i] !== a[2 * i + 1])],
    brute: (a) => a.reduce((x, y) => x ^ y, 0),
    hints: [
      'Look at positions, not values. Where does each pair start before the single sock?',
      'At even positions. And after it?',
      'At odd positions. Search for the first even position whose neighbour differs.',
    ],
    approach:
      'Before the single sock, pairs start at even positions. After it they start at odd ones. Binary search over pairs finds where the pattern breaks.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Benches far apart',
    level: 'Medium',
    pattern: search,
    say: 'Place `benches` benches at some of the given `spots` so that the closest two benches are as far apart as possible. Return that distance.',
    limits: [
      '2 ≤ benches ≤ spots.length ≤ 50,000',
      '0 ≤ spots[i] ≤ 1,000,000,000, all different, in any order',
    ],
    sig: 'benchDistance(spots: int[], benches: int) -> int',
    samples: [[[[1, 8, 2, 4, 9], 3], 'Use 1, 4 and 8.']],
    edges: [
      [[1, 2], 2],
      [[5, 1, 9], 2],
    ],
    random: (r, n) => {
      const a = r.shuffle(seq(200, (i) => i)).slice(0, Math.max(2, n));
      return [a, r.int(2, Math.min(a.length, 4))];
    },
    scale: (n) => [seq(n, (i) => i * 19 + noise(i, 19)), n >> 2],
    maxN: 50_000,
    solve: (a, k) => {
      a.sort(up);
      return (
        first(1, a.at(-1) - a[0] + 1, (d) => {
          let c = 1;
          let last = a[0];
          for (const x of a)
            if (x - last >= d) {
              c++;
              last = x;
            }
          return c < k;
        }) - 1
      );
    },
    brute: (a, k) =>
      Math.max(
        ...subsets([...a].sort(up))
          .filter((s) => s.length === k)
          .map((s) => Math.min(...s.slice(1).map((x, i) => x - s[i]))),
      ),
    hints: [
      'Fix a distance d. Can you check quickly whether it is possible?',
      'Always use the first spot, then the next one at least d away.',
      'If d works, every smaller distance works. Search for the largest that does.',
    ],
    approach:
      'Placing each bench as early as allowed leaves the most room, so the check is greedy. Being possible is true up to some distance and false after it, so binary search finds the edge.',
    cost: ['O(n log n + n log range)', 'O(1)'],
  }),
  problem({
    title: 'Missing invoice number',
    level: 'Easy',
    pattern: search,
    say: 'Invoices are numbered 1, 2, 3 and so on. You have a sorted list of those that exist. Return the `k`-th number that is missing from the list.',
    limits: [
      '1 ≤ invoices.length ≤ 200,000',
      '1 ≤ invoices[i], k ≤ 1,000,000,000',
      'Strictly increasing',
    ],
    sig: 'kthMissing(invoices: int[], k: int) -> int',
    samples: [[[[2, 3, 4, 7, 11], 5], '1, 5, 6, 8, 9.']],
    edges: [
      [[1], 1],
      [[2], 1],
      [[1, 2, 3], 2],
    ],
    random: (r, n) => [[...new Set(r.ints(one(n), 1, 20))].sort(up), r.int(1, 15)],
    scale: (n) => [seq(n, (i) => 2 * i + 2), n >> 1],
    maxN: 200_000,
    growth: 0,
    solve: (a, k) => k + first(0, a.length, (i) => i === a.length || a[i] - i - 1 >= k),
    brute: (a, k) => {
      let x = 0;
      let left = k;
      while (left) if (!a.includes(++x)) left--;
      return x;
    },
    hints: [
      'At position i, how many numbers are missing before it?',
      'With nothing missing, position i would hold i + 1.',
      'So `invoices[i] − i − 1` are missing. Search for the first position where that reaches k. The answer is that position plus k.',
    ],
    approach:
      'The number missing before position `i` never falls, so binary search it. If `i` invoices come before the answer, the answer is `k + i`.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Merge the bookings',
    level: 'Medium',
    pattern: intervals,
    say: 'Bookings `[start, end]` may overlap. Merge those that overlap or touch, and return the result sorted by start.',
    limits: ['1 ≤ bookings.length ≤ 50,000', '0 ≤ start ≤ end ≤ 1,000,000'],
    sig: 'mergeBookings(bookings: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [1, 3],
            [2, 6],
            [8, 10],
          ],
        ],
      ],
      [
        [
          [
            [4, 5],
            [1, 4],
          ],
        ],
        'They touch at 4.',
      ],
    ],
    edges: [
      [[[1, 1]]],
      [
        [
          [1, 9],
          [2, 3],
        ],
      ],
    ],
    random: (r, n) => [pairs(r, one(n), 25, 0)],
    scale: (n) => [seq(n, (i) => [noise(i, 900_000), noise(i, 900_000) + (i % 30)])],
    maxN: 50_000,
    solve: (a) => {
      a.sort((x, y) => x[0] - y[0]);
      const out = [];
      for (const [s, e] of a)
        if (out.length && s <= out.at(-1)[1]) out.at(-1)[1] = Math.max(out.at(-1)[1], e);
        else out.push([s, e]);
      return out;
    },
    brute: (a) => {
      let l = a.map((x) => [...x]);
      for (let go = true; go; ) {
        go = false;
        for (let i = 0; i < l.length && !go; i++)
          for (let j = i + 1; j < l.length && !go; j++)
            if (l[i][0] <= l[j][1] && l[j][0] <= l[i][1]) {
              const m = [Math.min(l[i][0], l[j][0]), Math.max(l[i][1], l[j][1])];
              l = l.filter((_, k) => k !== i && k !== j);
              l.push(m);
              go = true;
            }
      }
      return l.sort(byList);
    },
    hints: [
      'In what order should you look at them?',
      'Sorted by start, a booking can only touch the merged one just before it.',
      'If it starts before that one ends, extend the end to the larger of the two. Otherwise begin a new one.',
    ],
    approach:
      'After sorting by start, compare each booking with the last merged one only. Use the larger end when joining, because a short booking can sit fully inside a long one.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Squeeze in a meeting',
    level: 'Medium',
    pattern: intervals,
    say: 'Your calendar is sorted and has no overlaps. Add `meeting` and join it with anything it overlaps or touches. Return the new calendar.',
    limits: ['0 ≤ calendar.length ≤ 50,000', '0 ≤ start ≤ end ≤ 1,000,000'],
    sig: 'addMeeting(calendar: int[][], meeting: int[]) -> int[][]',
    samples: [
      [
        [
          [
            [1, 3],
            [6, 9],
          ],
          [2, 5],
        ],
      ],
      [[[], [4, 8]]],
    ],
    edges: [
      [[[1, 5]], [2, 3]],
      [[[1, 2]], [3, 4]],
      [[[3, 4]], [1, 2]],
      [
        [
          [1, 2],
          [5, 6],
        ],
        [0, 9],
      ],
    ],
    random: (r, n) => {
      let t = 0;
      const c = seq(n, () => {
        const s = t + r.int(1, 3);
        t = s + r.int(0, 2);
        return [s, t];
      });
      const s = r.int(0, 25);
      return [c, [s, s + r.int(0, 8)]];
    },
    scale: (n) => [seq(n, (i) => [4 * i, 4 * i + 1]), [n, 2 * n]],
    maxN: 50_000,
    solve: (c, m) => {
      let [s, e] = m;
      const l = [];
      const r = [];
      for (const [a, b] of c)
        if (b < s) l.push([a, b]);
        else if (a > e) r.push([a, b]);
        else {
          s = Math.min(s, a);
          e = Math.max(e, b);
        }
      return [...l, [s, e], ...r];
    },
    brute: (c, m) => {
      const all = [...c, m].sort(byList);
      const out = [];
      for (const [s, e] of all)
        if (out.length && s <= out.at(-1)[1]) out.at(-1)[1] = Math.max(out.at(-1)[1], e);
        else out.push([s, e]);
      return out;
    },
    hints: [
      'Every existing meeting is in one of three groups. Which?',
      'Fully before, fully after, or touching the new one.',
      'Copy the ones before, grow the new meeting over everything it touches, then copy the rest.',
    ],
    approach:
      'Meetings that end before the new one or start after it stay as they are. All others are swallowed by stretching the start and end. No sorting is needed.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Fewest talks to cancel',
    level: 'Medium',
    pattern: intervals,
    say: 'Talks `[start, end]` share one stage. A talk may start exactly when another ends. Return the fewest talks to cancel so that none overlap.',
    limits: ['1 ≤ talks.length ≤ 50,000', '0 ≤ start < end ≤ 1,000,000'],
    sig: 'talksToCancel(talks: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 2],
            [2, 3],
            [3, 4],
            [1, 3],
          ],
        ],
        'Cancel [1, 3].',
      ],
    ],
    edges: [
      [[[1, 2]]],
      [
        [
          [1, 2],
          [1, 2],
        ],
      ],
      [
        [
          [1, 9],
          [2, 3],
          [4, 5],
        ],
      ],
    ],
    random: (r, n) => [pairs(r, one(n), 12, 1)],
    scale: (n) => [seq(n, (i) => [noise(i, 900_000), noise(i, 900_000) + 1 + (i % 50)])],
    maxN: 50_000,
    solve: (a) => {
      a.sort((x, y) => x[1] - y[1]);
      let end = -1;
      let keep = 0;
      for (const [s, e] of a)
        if (s >= end) {
          keep++;
          end = e;
        }
      return a.length - keep;
    },
    brute: (a) =>
      a.length -
      Math.max(
        ...subsets(a)
          .filter((s) =>
            s.every((x, i) => s.every((y, j) => i === j || x[1] <= y[0] || y[1] <= x[0])),
          )
          .map((s) => s.length),
      ),
    hints: [
      'Think about which talks to keep. Which one should go first?',
      'Not the one that starts first. Which leaves the most room for the rest?',
      'The one that ends first. Sort by end and keep each talk that starts at or after the last kept end.',
    ],
    approach:
      'Keeping the talk that ends earliest never hurts, since any other first choice could be swapped for it. Sort by end time, keep greedily and subtract from the total.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'Rooms for every class',
    level: 'Medium',
    pattern: intervals,
    say: 'Classes run from `start` up to, but not including, `end`. Return the fewest rooms needed so that every class has one.',
    limits: ['1 ≤ classes.length ≤ 50,000', '0 ≤ start < end ≤ 1,000,000'],
    sig: 'roomsNeeded(classes: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 30],
            [5, 10],
            [15, 20],
          ],
        ],
      ],
      [
        [
          [
            [1, 5],
            [5, 9],
          ],
        ],
        'The second can reuse the room.',
      ],
    ],
    edges: [
      [[[1, 2]]],
      [
        [
          [1, 2],
          [1, 2],
          [1, 2],
        ],
      ],
    ],
    random: (r, n) => [pairs(r, one(n), 15, 1)],
    scale: (n) => [seq(n, (i) => [i, i + 1 + (n >> 1)])],
    maxN: 50_000,
    solve: (a) => {
      const s = a.map((x) => x[0]).sort(up);
      const e = a.map((x) => x[1]).sort(up);
      let j = 0;
      let best = 0;
      s.forEach((t, i) => {
        while (e[j] <= t) j++;
        best = Math.max(best, i - j + 1);
      });
      return best;
    },
    brute: (a) => Math.max(...a.map(([t]) => a.filter(([s, e]) => s <= t && t < e).length)),
    hints: [
      'When do you need the most rooms?',
      'At the busiest moment. When can that number go up?',
      'Only when a class starts. Sort starts and ends separately. For each start, subtract the classes that have already ended.',
    ],
    approach:
      'The answer is the largest number of classes running at once. Sweep the sorted starts with a pointer into the sorted ends. A heap of end times does the same and also tells you which room is free.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Pop every balloon',
    level: 'Medium',
    pattern: intervals,
    say: 'Balloon `i` covers a wall from `left` to `right`, edges included. A dart thrown at a point pops every balloon covering it. Return the fewest darts that pop them all.',
    limits: ['1 ≤ balloons.length ≤ 50,000', '−2,147,483,648 ≤ left ≤ right ≤ 2,147,483,647'],
    sig: 'dartsNeeded(balloons: int[][]) -> int',
    samples: [
      [
        [
          [
            [10, 16],
            [2, 8],
            [1, 6],
            [7, 12],
          ],
        ],
        'Throw at 6 and 11.',
      ],
      [
        [
          [
            [1, 2],
            [2, 3],
          ],
        ],
      ],
    ],
    edges: [
      [[[1, 1]]],
      [[[-2147483648, 2147483647]]],
      [
        [
          [1, 2],
          [3, 4],
        ],
      ],
    ],
    random: (r, n) => [pairs(r, one(n), 15, 0)],
    scale: (n) => [seq(n, (i) => [noise(i, 900_000), noise(i, 900_000) + (i % 50)])],
    maxN: 50_000,
    solve: (a) => {
      a.sort((x, y) => x[1] - y[1]);
      let d = 0;
      let at = -Infinity;
      for (const [l, r] of a)
        if (l > at) {
          d++;
          at = r;
        }
      return d;
    },
    brute: (a) => {
      const spots = a.map((x) => x[1]);
      return Math.min(
        ...subsets(spots)
          .filter((s) => a.every(([l, r]) => s.some((x) => l <= x && x <= r)))
          .map((s) => s.length),
      );
    },
    hints: [
      'Look at the balloon whose right edge comes first. Where should its dart go?',
      'As far right as possible while still hitting it.',
      'Sort by right edge. Throw at that edge, skip every balloon it hits, and repeat with the next one left.',
    ],
    approach:
      'The balloon that ends first needs a dart, and its right edge is the best place because it reaches the most others. Compare numbers directly when sorting, as subtracting extreme values overflows.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'When we are both free',
    level: 'Medium',
    pattern: intervals,
    say: 'Two people each list their free times, sorted and without overlaps. Return the times when both are free, in order. A single shared moment such as `[5, 5]` counts.',
    limits: ['0 ≤ length of each ≤ 50,000', '0 ≤ start ≤ end ≤ 1,000,000'],
    sig: 'bothFree(a: int[][], b: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [0, 2],
            [5, 10],
          ],
          [
            [1, 5],
            [8, 12],
          ],
        ],
      ],
    ],
    edges: [
      [[], [[1, 2]]],
      [[[1, 2]], [[3, 4]]],
      [
        [[1, 9]],
        [
          [2, 3],
          [4, 5],
        ],
      ],
    ],
    random: (r, n) => {
      const make = (k) => {
        let t = 0;
        return seq(k, () => {
          const s = t + r.int(1, 4);
          t = s + r.int(0, 4);
          return [s, t];
        });
      };
      return [make(n), make(r.int(0, n))];
    },
    scale: (n) => [seq(n, (i) => [6 * i, 6 * i + 3]), seq(n, (i) => [6 * i + 2, 6 * i + 5])],
    maxN: 50_000,
    solve: (a, b) => {
      const out = [];
      let i = 0;
      let j = 0;
      while (i < a.length && j < b.length) {
        const s = Math.max(a[i][0], b[j][0]);
        const e = Math.min(a[i][1], b[j][1]);
        if (s <= e) out.push([s, e]);
        if (a[i][1] < b[j][1]) i++;
        else j++;
      }
      return out;
    },
    brute: (a, b) =>
      a
        .flatMap((x) => b.map((y) => [Math.max(x[0], y[0]), Math.min(x[1], y[1])]))
        .filter(([s, e]) => s <= e)
        .sort(byList),
    hints: [
      'For two times, how do you find the shared part?',
      'Latest start to earliest end, if that makes sense. Which of the two is now finished?',
      'The one that ends first cannot overlap anything later. Move that pointer.',
    ],
    approach:
      'Two pointers. The overlap is from the later start to the earlier end. Then drop whichever time ends first, because nothing after it can reach back.',
    cost: ['O(n + m)', 'O(1) beyond the output'],
  }),
  problem({
    title: 'Bus with limited seats',
    level: 'Medium',
    pattern: intervals,
    say: 'A bus drives one way. Each trip `[people, from, to]` gets on at `from` and off at `to`, freeing the seats for people boarding there. Return whether the bus never exceeds `seats`.',
    limits: [
      '1 ≤ trips.length ≤ 50,000',
      '1 ≤ people ≤ 100',
      '0 ≤ from < to ≤ 1,000',
      '1 ≤ seats ≤ 100,000',
    ],
    sig: 'busFits(trips: int[][], seats: int) -> bool',
    samples: [
      [
        [
          [
            [2, 1, 5],
            [3, 3, 7],
          ],
          4,
        ],
      ],
      [
        [
          [
            [2, 1, 5],
            [3, 5, 7],
          ],
          3,
        ],
      ],
    ],
    edges: [
      [[[1, 0, 1]], 1],
      [[[5, 0, 1]], 4],
    ],
    random: (r, n) => [pairs(r, one(n), 15, 1).map(([a, b]) => [r.int(1, 4), a, b]), r.int(2, 12)],
    scale: (n) => [seq(n, (i) => [1, i % 500, 501 + (i % 400)]), 100_000],
    maxN: 50_000,
    solve: (t, k) => {
      const d = new Array(1001).fill(0);
      for (const [p, a, b] of t) {
        d[a] += p;
        d[b] -= p;
      }
      let on = 0;
      for (const x of d) {
        on += x;
        if (on > k) return false;
      }
      return true;
    },
    brute: (t, k) =>
      seq(1001, (x) => x).every(
        (x) => sum(t.filter(([, a, b]) => a <= x && x < b).map((y) => y[0])) <= k,
      ),
    hints: [
      'Where does the number on board change?',
      'Only at stops. Write down plus and minus at each stop.',
      'Fill an array of changes by position, then keep a running total and compare it with the seats.',
    ],
    approach:
      'Record +people at the start and −people at the end of each trip. The running total is the number on board. There are only 1,001 positions, so no sorting is needed.',
    cost: ['O(n + positions)', 'O(positions)'],
  }),
  problem({
    title: 'Smallest plan that covers you',
    level: 'Hard',
    pattern: intervals,
    say: 'Insurance plans cover ages `[from, to]`, both included. For each age in `ages`, return the width (`to − from + 1`) of the narrowest plan that covers it, or −1.',
    limits: ['1 ≤ plans.length, ages.length ≤ 30,000', '0 ≤ from ≤ to ≤ 1,000,000'],
    sig: 'narrowestPlan(plans: int[][], ages: int[]) -> int[]',
    samples: [
      [
        [
          [
            [1, 4],
            [2, 4],
            [3, 6],
            [4, 4],
          ],
          [2, 3, 4, 7],
        ],
      ],
    ],
    edges: [
      [[[1, 1]], [1, 2]],
      [
        [
          [1, 9],
          [5, 5],
        ],
        [5, 6],
      ],
    ],
    random: (r, n) => [pairs(r, one(n), 15, 0), r.ints(one(n), 0, 21)],
    scale: (n) => [seq(n, (i) => [i, i + n]), seq(n, (i) => noise(i, 2 * n))],
    maxN: 30_000,
    solve: (p, q) => {
      p.sort((a, b) => a[0] - b[0]);
      const h = new Heap((a, b) => a[0] < b[0]);
      const out = new Array(q.length);
      let i = 0;
      for (const k of q.map((_, j) => j).sort((a, b) => q[a] - q[b])) {
        while (i < p.length && p[i][0] <= q[k]) {
          h.push([p[i][1] - p[i][0] + 1, p[i][1]]);
          i++;
        }
        while (h.size && h.peek()[1] < q[k]) h.pop();
        out[k] = h.size ? h.peek()[0] : -1;
      }
      return out;
    },
    brute: (p, q) =>
      q.map((x) => {
        const w = p.filter(([a, b]) => a <= x && x <= b).map(([a, b]) => b - a + 1);
        return w.length ? Math.min(...w) : -1;
      }),
    hints: [
      'You may answer the ages in any order, as long as you return them in the original one.',
      'Going from young to old, plans become available and later expire. Which available plan do you want?',
      'Add plans that have started to a heap ordered by width. Throw away the top while it has expired. The top is then the answer.',
    ],
    approach:
      'Sort the ages but remember their positions. Sweep upward, pushing plans as they begin. Expired plans can stay in the heap until they reach the top, which keeps every step cheap.',
    cost: ['O((n + q) log n)', 'O(n)'],
  }),
  problem({
    title: 'Offers hidden by better ones',
    level: 'Medium',
    pattern: intervals,
    say: 'An offer `[from, to]` is pointless if a **different** offer covers all of it. All offers are different. Return how many offers are not pointless.',
    limits: ['1 ≤ offers.length ≤ 50,000', '0 ≤ from < to ≤ 1,000,000'],
    sig: 'usefulOffers(offers: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 4],
            [3, 6],
            [2, 8],
          ],
        ],
        '[3, 6] is inside [2, 8].',
      ],
    ],
    edges: [
      [[[1, 2]]],
      [
        [
          [1, 4],
          [1, 2],
        ],
      ],
      [
        [
          [1, 4],
          [3, 4],
        ],
      ],
    ],
    random: (r, n) => [[...new Map(pairs(r, one(n), 9, 1).map((x) => [x.join(), x])).values()]],
    scale: (n) => [seq(n, (i) => [i, 900_000 - i])],
    maxN: 50_000,
    solve: (a) => {
      a.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
      let c = 0;
      let far = -1;
      for (const [, e] of a)
        if (e > far) {
          c++;
          far = e;
        }
      return c;
    },
    brute: (a) =>
      a.filter((x, i) => !a.some((y, j) => i !== j && y[0] <= x[0] && x[1] <= y[1])).length,
    hints: [
      'Sort by start. What could still cover an offer?',
      'Something earlier that reaches at least as far.',
      'Track the furthest end so far. For equal starts put the longer offer first, or the short one gets counted.',
    ],
    approach:
      'In order of start, an offer is covered exactly when an earlier one ends at or after it. The tie rule, longest first for equal starts, is what makes it correct.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'Clay ball crash',
    level: 'Easy',
    pattern: heaps,
    say: "Take the two heaviest clay balls and crash them. Equal ones vanish. Otherwise the lighter vanishes and the heavier loses the lighter one's weight. Repeat until at most one ball is left. Return its weight, or 0.",
    limits: ['1 ≤ balls.length ≤ 50,000', '1 ≤ balls[i] ≤ 1,000,000'],
    sig: 'clayCrash(balls: int[]) -> int',
    samples: [[[[2, 7, 4, 1, 8, 1]]]],
    edges: [[[1]], [[2, 2]], [[3, 7]]],
    random: (r, n) => [r.ints(one(n), 1, 20)],
    scale: (n) => [seq(n, (i) => 1 + noise(i, 1_000_000))],
    maxN: 50_000,
    solve: (a) => {
      const h = new Heap((x, y) => x > y);
      for (const x of a) h.push(x);
      while (h.size > 1) {
        const d = h.pop() - h.pop();
        if (d) h.push(d);
      }
      return h.pop() ?? 0;
    },
    brute: (a) => {
      const l = [...a];
      while (l.length > 1) {
        l.sort(up);
        const d = l.pop() - l.pop();
        if (d) l.push(d);
      }
      return l[0] ?? 0;
    },
    hints: [
      'Sorting after every crash is a lot of work. What do you really need each time?',
      'Just the two largest.',
      'Use a max-heap: pop two, push the difference if it is not zero. In Python, store negative weights.',
    ],
    approach:
      'A heap gives the two heaviest in logarithmic time and takes the remainder back just as fast. Each crash removes at least one ball, so there are fewer than n of them.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Nearest cafés',
    level: 'Medium',
    pattern: heaps,
    say: 'You are at `(0, 0)`. Return the `count` nearest cafés, nearest first. Break ties by smaller x, then smaller y.',
    limits: ['1 ≤ count ≤ cafes.length ≤ 50,000', '−10,000 ≤ x, y ≤ 10,000'],
    sig: 'nearestCafes(cafes: int[][], count: int) -> int[][]',
    samples: [
      [
        [
          [
            [1, 3],
            [-2, 2],
          ],
          1,
        ],
      ],
      [
        [
          [
            [3, 3],
            [5, -1],
            [-2, 4],
          ],
          2,
        ],
      ],
    ],
    edges: [
      [[[0, 0]], 1],
      [
        [
          [1, 0],
          [-1, 0],
          [0, 1],
        ],
        2,
      ],
    ],
    random: (r, n) => [seq(one(n), () => r.ints(2, -4, 4)), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => [noise(i, 20_001) - 10_000, noise(i * 3, 20_001) - 10_000]), 100],
    maxN: 50_000,
    solve: (a, k) => {
      const far = (p, q) =>
        p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2 || p[0] - q[0] || p[1] - q[1];
      const h = new Heap((p, q) => far(p, q) > 0);
      for (const p of a) {
        h.push(p);
        if (h.size > k) h.pop();
      }
      return [...h.items].sort(far);
    },
    brute: (a, k) =>
      [...a]
        .sort((p, q) =>
          Math.hypot(...p) ** 2 - Math.hypot(...q) ** 2 > 0.5
            ? 1
            : Math.hypot(...q) ** 2 - Math.hypot(...p) ** 2 > 0.5
              ? -1
              : byList(p, q),
        )
        .slice(0, k),
    hints: [
      'Do you need the real distance to compare two cafés?',
      'The squared distance gives the same order. And if `count` is small, do you need to sort them all?',
      'Keep a heap of the best `count` with the farthest on top. Add each café, and remove the top when there are too many.',
    ],
    approach:
      'Compare squared distances to stay in whole numbers. A max-heap of size `count` drops the worst candidate each time, giving O(n log count).',
    cost: ['O(n log count)', 'O(count)'],
  }),
  problem({
    title: 'Kitchen with a cool-down',
    level: 'Medium',
    pattern: heaps,
    say: 'Each letter in `orders` is a type of dish, and each dish takes one minute. After cooking a type you must wait at least `rest` other minutes before cooking it again. Orders can be cooked in any order, and the kitchen may stand idle. Return the fewest minutes needed.',
    limits: ['1 ≤ orders.length ≤ 100,000', '0 ≤ rest ≤ 1,000', 'Uppercase English letters only'],
    sig: 'kitchenMinutes(orders: string, rest: int) -> int',
    samples: [[['AAABBB', 2], 'A B idle A B idle A B.'], [['AAAB', 0]]],
    edges: [
      ['A', 5],
      ['AA', 1],
      ['ABC', 3],
    ],
    random: (r, n) => [r.text(one(n), 'AAABBC'), r.int(0, 3)],
    scale: (n) => [seq(n, (i) => letters[i % 26].toUpperCase()).join(''), 30],
    maxN: 100_000,
    solve: (s, k) => {
      const c = {};
      for (const x of s) c[x] = (c[x] ?? 0) + 1;
      const v = Object.values(c);
      const m = Math.max(...v);
      return Math.max(s.length, (m - 1) * (k + 1) + v.filter((x) => x === m).length);
    },
    brute: (s, k) => {
      const c = new Map();
      for (const x of s) c.set(x, (c.get(x) ?? 0) + 1);
      const ready = new Map();
      let left = s.length;
      let t = 0;
      for (; left; t++) {
        const ok = [...c]
          .filter(([x, n]) => n && (ready.get(x) ?? 0) <= t)
          .sort((a, b) => b[1] - a[1]);
        if (ok.length) {
          const [x, n] = ok[0];
          c.set(x, n - 1);
          ready.set(x, t + k + 1);
          left--;
        }
      }
      return t;
    },
    hints: [
      'Which dish causes the most waiting?',
      'The most common one. Lay its cooking out with gaps between. What fills the gaps?',
      'With m of the most common dish, there are m − 1 blocks of rest + 1 minutes, plus one last minute for each type tied for most common. The answer is never less than the number of orders.',
    ],
    approach:
      'The most frequent dish sets a frame of `(m − 1) × (rest + 1)` minutes plus the tied types at the end. If other dishes overflow the frame, there is no idle time and the answer is the number of orders. Simulating with a heap also works.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Median as you go',
    level: 'Hard',
    pattern: heaps,
    say: 'Delivery times arrive one at a time. After each one, record **twice** the median of all times so far, so every answer is a whole number. With an even count the median is the average of the two middle times.',
    limits: ['1 ≤ times.length ≤ 50,000', '−1,000,000 ≤ times[i] ≤ 1,000,000'],
    sig: 'runningMedian(times: int[]) -> int[]',
    samples: [[[[5, 2, 8]], 'Medians 5, 3.5 and 5.']],
    edges: [[[1]], [[1, 1]], [[3, 2, 1]]],
    random: (r, n) => [r.ints(one(n), -9, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 1_000_000))],
    maxN: 50_000,
    solve: (a) => {
      const lo = new Heap((x, y) => x > y);
      const hi = new Heap((x, y) => x < y);
      return a.map((x) => {
        lo.push(x);
        hi.push(lo.pop());
        if (hi.size > lo.size) lo.push(hi.pop());
        return lo.size > hi.size ? 2 * lo.peek() : lo.peek() + hi.peek();
      });
    },
    brute: (a) =>
      a.map((_, i) => {
        const s = a.slice(0, i + 1).sort(up);
        return s[i >> 1] + s[(i + 1) >> 1];
      }),
    hints: [
      'Which one or two values do you need after each arrival?',
      'The largest of the lower half and the smallest of the upper half.',
      'Keep the lower half in a max-heap and the upper half in a min-heap. Pass each new value through one into the other and keep the sizes within one.',
    ],
    approach:
      'Two heaps face each other with the median between their tops. Pushing into the lower and moving its top to the upper keeps the halves ordered. Then move one back if the upper is larger.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Merge the checkout lines',
    level: 'Hard',
    pattern: heaps,
    say: 'Each checkout line is sorted by arrival time. Merge all of them into one sorted line.',
    limits: [
      '1 ≤ lines.length ≤ 5,000',
      '0 ≤ total people ≤ 50,000',
      '−1,000,000 ≤ time ≤ 1,000,000',
    ],
    sig: 'mergeLines(lines: int[][]) -> int[]',
    samples: [
      [
        [
          [
            [1, 4, 5],
            [1, 3, 4],
            [2, 6],
          ],
        ],
      ],
    ],
    edges: [[[[]]], [[[], [1]]], [[[1], [0]]]],
    random: (r, n) => [seq(one(n), () => r.ints(r.int(0, 4), -9, 9).sort(up))],
    scale: (n) => [seq(n, (i) => seq(10, (j) => i + j * n))],
    maxN: 5000,
    solve: (a) => {
      const h = new Heap((x, y) => x[0] < y[0]);
      a.forEach((l, i) => {
        if (l.length) h.push([l[0], i, 0]);
      });
      const out = [];
      while (h.size) {
        const [v, i, j] = h.pop();
        out.push(v);
        if (j + 1 < a[i].length) h.push([a[i][j + 1], i, j + 1]);
      }
      return out;
    },
    brute: (a) => a.flat().sort(up),
    hints: [
      'Who can be next in the merged line?',
      'Only the person at the front of some line. How do you find the earliest of many fronts quickly?',
      'Put each front in a min-heap with its line number. Pop one, then push the next person from the same line.',
    ],
    approach:
      'The heap holds one person for each line, so each step costs O(log k). Merging the lines in pairs, round after round, has the same cost and needs no heap.',
    cost: ['O(n log k)', 'O(k)'],
  }),
  problem({
    title: 'Tie the ropes together',
    level: 'Medium',
    pattern: heaps,
    say: 'Tying two ropes together costs the sum of their lengths and makes one rope of that length. Return the lowest total cost of joining all ropes into one.',
    limits: ['1 ≤ ropes.length ≤ 10,000', '1 ≤ ropes[i] ≤ 10,000'],
    sig: 'tieRopes(ropes: int[]) -> int',
    samples: [[[[4, 3, 2, 6]], '5, then 9, then 15.']],
    edges: [[[5]], [[1, 1]], [[1, 2, 3]]],
    random: (r, n) => [r.ints(Math.min(one(n), r.int(1, 6)), 1, 9)],
    scale: (n) => [seq(n, (i) => 1 + noise(i, 10_000))],
    maxN: 10_000,
    solve: (a) => {
      const h = new Heap((x, y) => x < y);
      for (const x of a) h.push(x);
      let c = 0;
      while (h.size > 1) {
        const s = h.pop() + h.pop();
        c += s;
        h.push(s);
      }
      return c;
    },
    brute: (a) => restCost(a),
    hints: [
      'A rope tied early is paid for again and again. Which should those be?',
      'The shortest ones.',
      'Always join the two shortest. A min-heap hands them to you and takes the result back.',
    ],
    approach:
      'The length of a rope is paid once for every tie it goes through, so short ropes should go through the most. Always joining the two shortest is best, just as in Huffman coding.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Numbers built from 2, 3 and 5',
    level: 'Medium',
    pattern: heaps,
    say: 'Some gears only fit sizes with no prime factor other than 2, 3 and 5. In order they are 1, 2, 3, 4, 5, 6, 8, 9, 10, 12 and so on. Return the `n`-th size.',
    limits: ['1 ≤ n ≤ 1,690'],
    sig: 'nthGear(n: int) -> int',
    samples: [[[10]], [[1]]],
    edges: [[2], [7], [30]],
    random: (r) => [r.int(1, 150)],
    scale: (n) => [n],
    maxN: 1690,
    solve: (n) => {
      const a = [1];
      let [i, j, k] = [0, 0, 0];
      while (a.length < n) {
        const x = Math.min(2 * a[i], 3 * a[j], 5 * a[k]);
        if (x === 2 * a[i]) i++;
        if (x === 3 * a[j]) j++;
        if (x === 5 * a[k]) k++;
        a.push(x);
      }
      return a[n - 1];
    },
    brute: (n) => {
      let c = 0;
      for (let x = 1; ; x++) {
        let y = x;
        for (const p of [2, 3, 5]) while (y % p === 0) y /= p;
        if (y === 1 && ++c === n) return x;
      }
    },
    hints: [
      'Testing every number wastes most of the time. Where does each new size come from?',
      'It is an earlier size times 2, 3 or 5.',
      'Keep one pointer for each factor. Take the smallest of the three candidates and advance every pointer that produced it.',
    ],
    approach:
      'Three sorted sequences, the list times 2, 3 and 5, are merged into the list itself. Advancing every pointer that matches the minimum avoids repeats like 6. A heap with a set also works.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Fund the next project',
    level: 'Hard',
    pattern: heaps,
    say: 'Project `i` needs `cost[i]` in hand to start and adds `profit[i]` to your money when it ends. The cost itself is not spent. Starting with `cash`, do at most `limit` projects, one at a time. Return the most money you can have.',
    limits: [
      '1 ≤ cost.length = profit.length ≤ 50,000',
      '1 ≤ limit ≤ 50,000',
      '0 ≤ cash, cost[i] ≤ 1,000,000',
      '0 ≤ profit[i] ≤ 10,000',
    ],
    sig: 'fundProjects(limit: int, cash: int, profit: int[], cost: int[]) -> int',
    samples: [[[2, 0, [1, 2, 3], [0, 1, 1]], 'Project 0, then project 2.']],
    edges: [
      [1, 0, [5], [1]],
      [3, 0, [1], [0]],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), r.int(1, 6));
      return [r.int(1, 4), r.int(0, 3), r.ints(k, 0, 5), r.ints(k, 0, 8)];
    },
    scale: (n) => [n, 0, seq(n, (i) => i % 100), seq(n, (i) => i)],
    maxN: 50_000,
    solve: (k, w, p, c) => {
      const o = c.map((_, i) => i).sort((a, b) => c[a] - c[b]);
      const h = new Heap((a, b) => a > b);
      let i = 0;
      for (let t = 0; t < k; t++) {
        while (i < o.length && c[o[i]] <= w) h.push(p[o[i++]]);
        if (!h.size) break;
        w += h.pop();
      }
      return w;
    },
    brute: (k, w, p, c) => {
      const go = (left, m, used) => {
        let best = m;
        if (left)
          p.forEach((x, i) => {
            if (!used.includes(i) && c[i] <= m)
              best = Math.max(best, go(left - 1, m + x, [...used, i]));
          });
        return best;
      };
      return go(k, w, []);
    },
    hints: [
      'Of the projects you can afford now, which should you pick?',
      'The most profitable. More money never closes a door.',
      'Sort by cost. As your money grows, move affordable projects into a max-heap of profits and take the top each time.',
    ],
    approach:
      'Taking the best affordable profit is always safe, because money only opens more options. The sorted list decides what is affordable and the heap decides what is best.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'No twin letters',
    level: 'Medium',
    pattern: heaps,
    say: 'Return whether the letters of `word` can be rearranged so that no two equal letters are side by side.',
    limits: ['1 ≤ word.length ≤ 100,000', 'Lowercase English letters only'],
    sig: 'noTwins(word: string) -> bool',
    samples: [[['aab'], 'aba.'], [['aaab']]],
    edges: [['a'], ['aa'], ['aabb']],
    random: (r, n) => [r.text(Math.min(one(n), r.int(1, 7)), 'aab')],
    scale: (n) => ['a'.repeat(n >> 1) + 'b'.repeat(n >> 1)],
    maxN: 100_000,
    solve: (s) => {
      const c = {};
      for (const x of s) c[x] = (c[x] ?? 0) + 1;
      return Math.max(...Object.values(c)) <= (s.length + 1) >> 1;
    },
    brute: (s) => perms([...s]).some((p) => p.every((c, i) => c !== p[i + 1])),
    hints: [
      'Which letter is the hardest to place?',
      'The most common one needs another letter between each copy.',
      'It works exactly when the largest count is at most (n + 1) / 2, rounded down. To build the word, always take the most common letter that differs from the last.',
    ],
    approach:
      'With `m` copies of one letter you need at least `m − 1` others between them, so `m ≤ (n + 1) / 2`. That is also enough: fill even positions first, starting with the most common letter.',
    cost: ['O(n)', 'O(1)'],
  }),
];

/** The slow way to join ropes: try every pair. */
function restCost(a) {
  if (a.length < 2) return 0;
  return Math.min(
    ...spans(a.length)
      .filter(([i, j]) => j < a.length && i < j)
      .map(([i, j]) => {
        const s = a[i] + a[j];
        return s + restCost([...a.filter((_, k) => k !== i && k !== j), s]);
      }),
  );
}
