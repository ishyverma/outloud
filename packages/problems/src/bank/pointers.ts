// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { byList, noise, one, seq, spans, sum, up } from './kit.ts';

const pattern = 'Two pointers';
const slide = 'Sliding window';
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const flip = (s) => [...s].reverse().join('');

export default [
  problem({
    title: 'Mirror phrase',
    level: 'Easy',
    pattern,
    say: 'A phrase is a mirror if it reads the same in both directions once you ignore capitals, spaces and punctuation. Digits count. Return whether `phrase` is a mirror.',
    limits: ['1 ≤ phrase.length ≤ 200,000', 'Printable ASCII characters'],
    sig: 'mirrorPhrase(phrase: string) -> bool',
    samples: [[['Was it a car or a cat I saw?']], [['hello']]],
    edges: [[' '], ['a.'], ['0P'], ['ab_a']],
    random: (r, n) => [r.text(one(n), 'aAb, ')],
    scale: (n) => ['a'.repeat(n)],
    maxN: 200_000,
    solve: (s) => {
      const ok = (c) => /[a-z0-9]/.test(c);
      const t = s.toLowerCase();
      let i = 0;
      let j = t.length - 1;
      while (i < j) {
        if (!ok(t[i])) i++;
        else if (!ok(t[j])) j--;
        else if (t[i++] !== t[j--]) return false;
      }
      return true;
    },
    brute: (s) => clean(s) === flip(clean(s)),
    hints: [
      'Making a cleaned copy and reversing it works. Can you avoid the copies?',
      'Start one finger at each end.',
      'Move each finger past anything that is not a letter or digit, compare in lower case, and step inward.',
    ],
    approach:
      'Two pointers walk inward, each skipping characters that do not count. One mismatch settles it.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Mirror with one slip',
    level: 'Medium',
    pattern,
    say: 'Return whether `word` can read the same in both directions after deleting **at most one** letter.',
    limits: ['1 ≤ word.length ≤ 200,000', 'Lowercase English letters only'],
    sig: 'mirrorWithSlip(word: string) -> bool',
    samples: [[['abca'], 'Delete b or c.'], [['abc']]],
    edges: [['a'], ['ab'], ['deeee'], ['cbbcc']],
    random: (r, n) => {
      const h = r.text(n >> 1, 'ab');
      const s = h + flip(h);
      const i = r.int(0, s.length);
      return [s.slice(0, i) + r.text(1, 'abc') + s.slice(i)];
    },
    scale: (n) => [`${'a'.repeat(n - 1)}b`],
    maxN: 200_000,
    solve: (s) => {
      const ok = (i, j) => {
        while (i < j) if (s[i++] !== s[j--]) return false;
        return true;
      };
      let i = 0;
      let j = s.length - 1;
      while (i < j && s[i] === s[j]) {
        i++;
        j--;
      }
      return i >= j || ok(i + 1, j) || ok(i, j - 1);
    },
    brute: (s) =>
      s === flip(s) ||
      seq(s.length, (i) => s.slice(0, i) + s.slice(i + 1)).some((t) => t === flip(t)),
    hints: [
      'Compare from both ends. What are your options at the first mismatch?',
      'Delete the left letter or the right one. After that, no more deletions.',
      'At the first mismatch, check whether either inner stretch is a plain mirror.',
    ],
    approach:
      'Everything outside the first mismatch already matches, so the deleted letter must be one of those two. Test both remaining stretches directly, which keeps the whole thing linear.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Two weights on a sorted shelf',
    level: 'Easy',
    pattern,
    say: 'Weights sit on a shelf from lightest to heaviest. Return the positions `[i, j]` with `i < j` of two weights that add up to `target`. If several pairs work, return the one with the smallest `i`. Return an empty list if none does.\n\nUse only a constant amount of extra memory. All weights are different.',
    limits: [
      '1 ≤ weights.length ≤ 200,000',
      '−1,000,000 ≤ weights[i] ≤ 1,000,000',
      'Strictly increasing',
    ],
    sig: 'twoWeights(weights: int[], target: int) -> int[]',
    samples: [[[[2, 5, 8, 11], 13], '2 + 11, before 5 + 8.'], [[[1, 2], 9]]],
    edges: [
      [[1], 2],
      [[-3, 0, 3], 0],
    ],
    random: (r, n) => [[...new Set(r.ints(one(n), -9, 9))].sort(up), r.int(-10, 10)],
    scale: (n) => [seq(n, (i) => i), 2 * n],
    maxN: 200_000,
    solve: (a, t) => {
      let i = 0;
      let j = a.length - 1;
      while (i < j) {
        const s = a[i] + a[j];
        if (s === t) return [i, j];
        if (s < t) i++;
        else j--;
      }
      return [];
    },
    brute: (a, t) => {
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === t) return [i, j];
      return [];
    },
    hints: [
      'Add the lightest and the heaviest. What does the result tell you?',
      'If the sum is too small, one of those two can never be part of an answer.',
      'Too small, move the left pointer right. Too large, move the right pointer left.',
    ],
    approach:
      'If the lightest plus the heaviest is too small, the lightest cannot work with anything, so drop it. If it is too large, drop the heaviest. Each step removes one weight for good.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Three debts that cancel',
    level: 'Medium',
    pattern,
    say: 'Balances are positive when someone is owed money and negative when they owe it. Find every **different** set of three balances that adds to 0.\n\nReturn each set in increasing order, and list the sets in increasing order too, comparing first values, then second.',
    limits: ['3 ≤ balances.length ≤ 1,500', '−100,000 ≤ balances[i] ≤ 100,000'],
    sig: 'cancellingDebts(balances: int[]) -> int[][]',
    samples: [[[[-1, 0, 1, 2, -1, -4]]], [[[1, 2, 3]]]],
    edges: [[[0, 0, 0]], [[0, 0, 0, 0]], [[-2, 0, 1, 1, 2]]],
    random: (r, n) => [r.ints(Math.max(3, n), -5, 5)],
    scale: (n) => [seq(n, (i) => (i * 131) % 100_000)],
    maxN: 1500,
    growth: 2,
    solve: (a) => {
      a.sort(up);
      const out = [];
      for (let i = 0; i < a.length - 2; i++) {
        if (i && a[i] === a[i - 1]) continue;
        let l = i + 1;
        let h = a.length - 1;
        while (l < h) {
          const s = a[i] + a[l] + a[h];
          if (s < 0) l++;
          else if (s > 0) h--;
          else {
            out.push([a[i], a[l], a[h]]);
            l++;
            while (l < h && a[l] === a[l - 1]) l++;
          }
        }
      }
      return out.map((t) => t.map((x) => x + 0));
    },
    brute: (a) => {
      const m = new Map();
      a.forEach((x, i) => {
        a.forEach((y, j) => {
          a.forEach((z, k) => {
            if (i < j && j < k && x + y + z === 0) {
              const t = [x, y, z].sort(up);
              m.set(t.join(), t);
            }
          });
        });
      });
      return [...m.values()].sort(byList);
    },
    hints: [
      'Fix one balance. What problem is left?',
      'Sort first. Then the rest is finding two numbers with a known sum.',
      'For each first value, run two pointers over what follows. Skip equal neighbours to avoid repeats.',
    ],
    approach:
      'Sorting lets you fix the smallest value and find the other two with pointers moving inward. Skipping repeated values at both levels gives each set once, with no set of results needed.',
    cost: ['O(n²)', 'O(1) beyond the output'],
  }),
  problem({
    title: 'Closest three-item bill',
    level: 'Medium',
    pattern,
    say: 'Pick exactly three items so that their total is as close as possible to `target`. Return that total. If two totals are equally close, return the smaller.',
    limits: [
      '3 ≤ prices.length ≤ 1,500',
      '−100,000 ≤ prices[i] ≤ 100,000',
      '−300,000 ≤ target ≤ 300,000',
    ],
    sig: 'closestBill(prices: int[], target: int) -> int',
    samples: [[[[-1, 2, 1, -4], 1], '−1 + 2 + 1 = 2.']],
    edges: [
      [[0, 0, 0], 5],
      [[1, 1, 1, 3], 4],
    ],
    random: (r, n) => [r.ints(Math.max(3, n), -9, 9), r.int(-20, 20)],
    scale: (n) => [seq(n, (i) => ((i * 137) % 100_000) * 1), 299_999],
    maxN: 1500,
    growth: 2,
    solve: (a, t) => {
      a.sort(up);
      let best = a[0] + a[1] + a[2];
      for (let i = 0; i < a.length - 2; i++) {
        let l = i + 1;
        let h = a.length - 1;
        while (l < h) {
          const s = a[i] + a[l] + a[h];
          const d = Math.abs(s - t) - Math.abs(best - t);
          if (d < 0 || (d === 0 && s < best)) best = s;
          if (s < t) l++;
          else if (s > t) h--;
          else return s;
        }
      }
      return best;
    },
    brute: (a, t) => {
      const all = [];
      a.forEach((x, i) => {
        a.forEach((y, j) => {
          a.forEach((z, k) => {
            if (i < j && j < k) all.push(x + y + z);
          });
        });
      });
      return all.sort((x, y) => Math.abs(x - t) - Math.abs(y - t) || x - y)[0];
    },
    hints: [
      'Trying every trio repeats a lot of near-identical totals. What would sorting allow?',
      'Fix one item and squeeze the other two from both ends.',
      'Move the left pointer when the total is under target and the right one when it is over, keeping the closest total seen.',
    ],
    approach:
      'Sort, fix the first item and close in with two pointers. Each move goes toward the target, so every total worth seeing is seen. Compare on distance, then on size for ties.',
    cost: ['O(n²)', 'O(1)'],
  }),
  problem({
    title: 'Trios under budget',
    level: 'Medium',
    pattern,
    say: 'Return how many ways there are to choose three items at different positions whose total is **strictly less** than `budget`.',
    limits: ['3 ≤ prices.length ≤ 1,000', '−1,000 ≤ prices[i] ≤ 1,000', '−3,000 ≤ budget ≤ 3,000'],
    sig: 'triosUnderBudget(prices: int[], budget: int) -> int',
    samples: [[[[-2, 0, 1, 3], 2], '−2 + 0 + 1 and −2 + 0 + 3.']],
    edges: [
      [[0, 0, 0], 0],
      [[0, 0, 0], 1],
    ],
    random: (r, n) => [r.ints(Math.max(3, n), -5, 5), r.int(-8, 8)],
    scale: (n) => [seq(n, (i) => noise(i, 2000) - 1000), 0],
    maxN: 1000,
    growth: 2,
    solve: (a, t) => {
      a.sort(up);
      let c = 0;
      for (let i = 0; i < a.length - 2; i++) {
        let l = i + 1;
        let h = a.length - 1;
        while (l < h)
          if (a[i] + a[l] + a[h] < t) c += h - l++;
          else h--;
      }
      return c;
    },
    brute: (a, t) => {
      let c = 0;
      a.forEach((x, i) => {
        a.forEach((y, j) => {
          a.forEach((z, k) => {
            if (i < j && j < k && x + y + z < t) c++;
          });
        });
      });
      return c;
    },
    hints: [
      'Order does not matter for counting, so you may sort.',
      'With the first item fixed and pointers at both ends, a total under budget tells you about many trios at once.',
      'If left + right fits, then left fits with everything up to right. Add `right − left` and move left.',
    ],
    approach:
      'After sorting, a fitting total with the right pointer also fits for every position between the pointers, so add them all in one step.',
    cost: ['O(n²)', 'O(1)'],
  }),
  problem({
    title: 'Banner between two poles',
    level: 'Medium',
    pattern,
    say: 'Poles stand one metre apart. A rectangular banner hangs between two poles, from the ground up to the top of the **shorter** one. Return the largest banner area.',
    limits: ['2 ≤ poles.length ≤ 200,000', '0 ≤ poles[i] ≤ 10,000'],
    sig: 'largestBanner(poles: int[]) -> int',
    samples: [[[[1, 8, 6, 2, 5, 4, 8, 3, 7]], 'Poles 1 and 8 give 7 × 7.']],
    edges: [[[0, 0]], [[1, 1]], [[4, 3, 2, 1, 4]]],
    random: (r, n) => [r.ints(Math.max(2, n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 10_000))],
    maxN: 200_000,
    solve: (a) => {
      let i = 0;
      let j = a.length - 1;
      let best = 0;
      while (i < j) {
        best = Math.max(best, (j - i) * Math.min(a[i], a[j]));
        if (a[i] < a[j]) i++;
        else j--;
      }
      return best;
    },
    brute: (a) =>
      Math.max(...a.flatMap((x, i) => a.map((y, j) => Math.abs(i - j) * Math.min(x, y)))),
    hints: [
      'Start with the widest banner. How could a narrower one be larger?',
      'Only if it is taller. Which pole limits the height now?',
      'Move the pointer at the shorter pole inward, since keeping it can never help.',
    ],
    approach:
      'Begin at both ends. Any narrower banner that keeps the shorter pole is no taller, so that pole is finished and its pointer moves in.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'One of each stamp',
    level: 'Easy',
    pattern,
    say: 'Stamps are sorted by number, with repeats. Return the list with each number kept once, still sorted. Try to reuse the same list.',
    limits: [
      '0 ≤ stamps.length ≤ 200,000',
      '−1,000,000 ≤ stamps[i] ≤ 1,000,000',
      'Sorted in increasing order',
    ],
    sig: 'oneOfEach(stamps: int[]) -> int[]',
    samples: [[[[1, 1, 2, 3, 3]]]],
    edges: [[[]], [[5]], [[2, 2, 2]]],
    random: (r, n) => [r.ints(n, -4, 4).sort(up)],
    scale: (n) => [seq(n, (i) => i >> 1)],
    maxN: 200_000,
    solve: (a) => {
      let w = 0;
      for (const x of a) if (w === 0 || a[w - 1] !== x) a[w++] = x;
      return a.slice(0, w);
    },
    brute: (a) => a.filter((x, i) => a.indexOf(x) === i),
    hints: [
      'Repeats are always next to each other. Why?',
      'Keep a position for the next stamp worth keeping.',
      'Copy a stamp to that position only when it differs from the last one you kept.',
    ],
    approach:
      'In a sorted list repeats are neighbours, so compare each stamp with the last one kept. A write position lets you do it in the same list.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Three bins of laundry',
    level: 'Medium',
    pattern,
    say: 'Each item is `0` for white, `1` for coloured or `2` for dark. Put the whites first, then coloured, then dark, in a **single pass** and without a sorting function.',
    limits: ['1 ≤ items.length ≤ 200,000', 'items[i] is 0, 1 or 2'],
    sig: 'sortLaundry(items: int[]) -> int[]',
    samples: [[[[2, 0, 2, 1, 1, 0]]]],
    edges: [[[0]], [[2, 1, 0]], [[1, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 2)],
    scale: (n) => [seq(n, (i) => 2 - (i % 3))],
    maxN: 200_000,
    solve: (a) => {
      let lo = 0;
      let i = 0;
      let hi = a.length - 1;
      while (i <= hi) {
        if (a[i] === 0) {
          [a[i], a[lo]] = [a[lo], a[i]];
          i++;
          lo++;
        } else if (a[i] === 2) {
          [a[i], a[hi]] = [a[hi], a[i]];
          hi--;
        } else i++;
      }
      return a;
    },
    brute: (a) => [...a].sort(up),
    hints: [
      'Counting each kind takes two passes. What could one pass do?',
      'Keep a growing white area on the left and a growing dark area on the right.',
      'Swap a 0 to the left edge and move on. Swap a 2 to the right edge, but look again at what came back.',
    ],
    approach:
      'Three pointers split the list into white, coloured, unknown and dark. After swapping with the dark edge, the item you receive has not been checked yet, so do not advance.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Merge two queues',
    level: 'Easy',
    pattern,
    say: 'Two queues are each sorted by ticket number. Merge them into one sorted queue.',
    limits: ['0 ≤ length of each queue ≤ 100,000', '−1,000,000 ≤ ticket ≤ 1,000,000'],
    sig: 'mergeQueues(a: int[], b: int[]) -> int[]',
    samples: [
      [
        [
          [1, 4, 9],
          [2, 4],
        ],
      ],
      [[[], [3]]],
    ],
    edges: [
      [[], []],
      [[1], [1]],
      [
        [5, 6],
        [1, 2],
      ],
    ],
    random: (r, n) => [r.ints(n, -9, 9).sort(up), r.ints(r.int(0, n), -9, 9).sort(up)],
    scale: (n) => [seq(n, (i) => i * 2), seq(n, (i) => i * 2 + 1)],
    maxN: 100_000,
    solve: (a, b) => {
      const out = [];
      let i = 0;
      let j = 0;
      while (i < a.length || j < b.length)
        if (j === b.length || (i < a.length && a[i] <= b[j])) out.push(a[i++]);
        else out.push(b[j++]);
      return out;
    },
    brute: (a, b) => [...a, ...b].sort(up),
    hints: [
      'Who can be first in the merged queue?',
      'Only one of the two front people. Then ask the same question again.',
      'Compare the fronts, take the smaller and move that pointer. When one queue runs out, take the rest of the other.',
    ],
    approach:
      'The next ticket is always at the front of one of the queues. Compare the fronts and advance. This is the merge step of merge sort.',
    cost: ['O(n + m)', 'O(n + m)'],
  }),
  problem({
    title: 'Distances from the lamp',
    level: 'Easy',
    pattern,
    say: 'Positions along a road are sorted, and a lamp stands at 0. Brightness depends on the **square** of the distance. Return the squares of all positions, smallest first, in linear time.',
    limits: [
      '1 ≤ positions.length ≤ 200,000',
      '−40,000 ≤ positions[i] ≤ 40,000',
      'Sorted in increasing order',
    ],
    sig: 'squaredDistances(positions: int[]) -> int[]',
    samples: [[[[-4, -1, 0, 3, 10]]]],
    edges: [[[0]], [[-2, -1]], [[-1, 1]]],
    random: (r, n) => [r.ints(one(n), -9, 9).sort(up)],
    scale: (n) => [seq(n, (i) => Math.floor((i * 80_000) / n) - 40_000)],
    maxN: 200_000,
    solve: (a) => {
      const out = new Array(a.length);
      let i = 0;
      let j = a.length - 1;
      for (let w = j; w >= 0; w--)
        out[w] = Math.abs(a[i]) > Math.abs(a[j]) ? a[i++] ** 2 : a[j--] ** 2;
      return out;
    },
    brute: (a) => a.map((x) => x * x).sort(up),
    hints: [
      'Squaring breaks the order. Where can the largest square be?',
      'At one of the two ends.',
      'Compare the ends, write the larger square at the back of the answer, and move that pointer inward.',
    ],
    approach:
      'The largest square comes from one end or the other, so fill the answer from the back with two pointers.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Announce it backwards',
    level: 'Medium',
    pattern: 'Strings',
    say: 'Return the words of `line` in reverse order with exactly one space between them. Remove spaces at the start and end.',
    limits: ['1 ≤ line.length ≤ 100,000', 'Letters and spaces, with at least one word'],
    sig: 'reverseWords(line: string) -> string',
    samples: [[['the  train is late ']], [['go']]],
    edges: [[' a '], ['a b'], ['  ab   c']],
    random: (r, n) => [`${r.text(n, 'ab  ')}x${r.text(r.int(0, 3), 'a ')}`],
    scale: (n) => ['ab '.repeat(Math.floor(n / 3))],
    maxN: 100_000,
    solve: (s) =>
      s
        .split(' ')
        .filter((w) => w)
        .reverse()
        .join(' '),
    brute: (s) => {
      const w = [];
      let c = '';
      for (const x of `${s} `)
        if (x === ' ') {
          if (c) w.unshift(c);
          c = '';
        } else c += x;
      return w.join(' ');
    },
    hints: [
      'Split it into words first. What do double spaces produce?',
      'Drop the empty pieces.',
      'To do it in place, reverse the whole line, then reverse each word.',
    ],
    approach:
      'Split on spaces, drop the empties, reverse and join. In a language with editable strings, reversing everything and then each word needs no extra memory.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Hidden in the headline',
    level: 'Easy',
    pattern,
    say: 'Return whether you can get `word` by deleting some letters of `headline`, without changing the order of the rest.',
    limits: [
      '0 ≤ word.length ≤ 1,000',
      '0 ≤ headline.length ≤ 200,000',
      'Lowercase English letters only',
    ],
    sig: 'hiddenIn(word: string, headline: string) -> bool',
    samples: [[['ace', 'abcde']], [['aec', 'abcde'], 'The order is wrong.']],
    edges: [
      ['', ''],
      ['a', ''],
      ['', 'a'],
      ['aa', 'a'],
    ],
    random: (r, n) => [r.text(r.int(0, 3), 'abc'), r.text(n, 'abc')],
    scale: (n) => ['a'.repeat(500), 'ab'.repeat(n >> 1)],
    maxN: 200_000,
    solve: (a, b) => {
      let i = 0;
      for (const c of b) if (c === a[i]) i++;
      return i >= a.length;
    },
    brute: (a, b) => {
      const go = (i, j) =>
        i === a.length || (j < b.length && ((a[i] === b[j] && go(i + 1, j + 1)) || go(i, j + 1)));
      return go(0, 0);
    },
    hints: [
      'Look for the first letter of the word. Is it ever wrong to take the first match?',
      'Taking the earliest match leaves the most room for the rest.',
      'Walk the headline with one pointer in the word. Advance it on each match, and check that it reaches the end.',
    ],
    approach:
      'Matching each letter as early as possible is always safe, so one pass with a pointer into the word is enough.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Two to a kayak',
    level: 'Medium',
    pattern,
    say: 'Each kayak holds at most two people and at most `limit` kilograms. Return the fewest kayaks needed for everyone.',
    limits: ['1 ≤ people.length ≤ 100,000', '1 ≤ people[i] ≤ limit ≤ 30,000'],
    sig: 'kayaksNeeded(people: int[], limit: int) -> int',
    samples: [[[[3, 2, 2, 1], 3], '1 and 2 share, then 2 and 3 go alone.']],
    edges: [
      [[1], 1],
      [[2, 2], 3],
      [[1, 1], 2],
    ],
    random: (r, n) => {
      const l = r.int(3, 9);
      return [r.ints(one(n), 1, l), l];
    },
    scale: (n) => [seq(n, (i) => 1 + noise(i, 30_000)), 30_000],
    maxN: 100_000,
    solve: (a, l) => {
      a.sort(up);
      let i = 0;
      let j = a.length - 1;
      let c = 0;
      while (i <= j) {
        if (a[i] + a[j] <= l) i++;
        j--;
        c++;
      }
      return c;
    },
    brute: (a, l) => {
      const go = (left) => {
        if (!left.length) return 0;
        const [x, ...rest] = left;
        let best = 1 + go(rest);
        rest.forEach((y, i) => {
          if (x + y <= l) best = Math.min(best, 1 + go(rest.filter((_, j) => j !== i)));
        });
        return best;
      };
      return go(a);
    },
    hints: [
      'Start with the heaviest person. Who is their best partner?',
      'If the lightest person does not fit with them, nobody does.',
      'Sort. Pair the heaviest with the lightest when they fit, otherwise the heaviest goes alone.',
    ],
    approach:
      'The heaviest person needs a kayak either way. If the lightest fits beside them, sharing costs nothing. If not, no one fits. Sort and use two pointers.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'Pack the message',
    level: 'Medium',
    pattern,
    say: 'Shorten a message by replacing each run of the same letter with the letter and the length of the run. A run of one is written as just the letter. Return the result.',
    limits: ['1 ≤ message.length ≤ 200,000', 'Lowercase English letters only'],
    sig: 'packMessage(message: string) -> string',
    samples: [[['aabccc'], 'a2bc3.'], [['abc']]],
    edges: [['a'], ['aaaaaaaaaaaa'], ['aba']],
    random: (r, n) => [r.text(one(n), 'ab')],
    scale: (n) => [seq(n, (i) => 'abc'[Math.floor(i / 3) % 3]).join('')],
    maxN: 200_000,
    solve: (s) => {
      const out = [];
      for (let i = 0; i < s.length; ) {
        let j = i;
        while (s[j] === s[i]) j++;
        out.push(s[i]);
        if (j - i > 1) out.push(j - i);
        i = j;
      }
      return out.join('');
    },
    brute: (s) => s.replace(/(.)\1+/g, (m, c) => c + m.length),
    hints: [
      'How do you know where a run ends?',
      'Keep the start of the run and move a second pointer until the letter changes.',
      'Write the letter, and the length if it is over one. Then start the next run there. Remember the last run.',
    ],
    approach:
      'One pointer marks the start of a run and another finds its end. Collect the pieces in a list and join them, since adding to a string in a loop can be quadratic.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Typing with backspace',
    level: 'Medium',
    pattern,
    say: 'Two people type into empty documents. `#` means backspace, which does nothing on an empty document. Return whether both end with the same text. Try to use constant extra memory.',
    limits: ['1 ≤ length of each ≤ 200,000', 'Lowercase letters and #'],
    sig: 'sameTyping(a: string, b: string) -> bool',
    samples: [[['ab#c', 'ad#c'], 'Both are ac.'], [['a#', 'b']]],
    edges: [
      ['#', '##'],
      ['ab##', 'c#d#'],
      ['a##c', '#a#c'],
    ],
    random: (r, n) => [r.text(one(n), 'ab##'), r.text(one(n), 'ab##')],
    scale: (n) => ['ab#'.repeat(Math.floor(n / 3)), 'ac#'.repeat(Math.floor(n / 3))],
    maxN: 200_000,
    solve: (a, b) => {
      const back = (s, i) => {
        let skip = 0;
        while (i >= 0 && (s[i] === '#' || skip)) {
          skip += s[i] === '#' ? 1 : -1;
          i--;
        }
        return i;
      };
      let i = a.length - 1;
      let j = b.length - 1;
      for (;;) {
        i = back(a, i);
        j = back(b, j);
        if (i < 0 || j < 0) return i < 0 && j < 0;
        if (a[i--] !== b[j--]) return false;
      }
    },
    brute: (a, b) => {
      const type = (s) => [...s].reduce((t, c) => (c === '#' ? t.slice(0, -1) : t + c), '');
      return type(a) === type(b);
    },
    hints: [
      'Building both texts with a stack works. Why is it hard to read forwards without one?',
      'Reading backwards, you already know how many letters will be deleted.',
      'From the end, count backspaces and skip that many letters. Compare the next letters that survive.',
    ],
    approach:
      'Going backwards, a `#` means "skip one more letter", so you never add text that is later removed. Find the next surviving letter in each and compare.',
    cost: ['O(n + m)', 'O(1)'],
  }),
  problem({
    title: 'Busiest hour block',
    level: 'Easy',
    pattern: slide,
    say: 'Return the largest total number of customers over any `hours` hours in a row.',
    limits: [
      '1 ≤ hours ≤ customers.length ≤ 200,000',
      '−1,000 ≤ customers[i] ≤ 1,000 (refund queues count as negative)',
    ],
    sig: 'busiestBlock(customers: int[], hours: int) -> int',
    samples: [[[[2, 1, 5, 1, 3, 2], 3], '5 + 1 + 3.']],
    edges: [
      [[-4], 1],
      [[1, 2], 2],
      [[-1, -2, -3], 2],
    ],
    random: (r, n) => [r.ints(one(n), -5, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => noise(i, 1000)), n >> 1],
    maxN: 200_000,
    solve: (a, k) => {
      let s = sum(a.slice(0, k));
      let best = s;
      for (let i = k; i < a.length; i++) {
        s += a[i] - a[i - k];
        best = Math.max(best, s);
      }
      return best;
    },
    brute: (a, k) => Math.max(...seq(a.length - k + 1, (i) => sum(a.slice(i, i + k)))),
    hints: [
      'Two neighbouring blocks share almost every hour.',
      'What changes when the block moves one hour?',
      'Add the hour that enters and subtract the one that leaves.',
    ],
    approach:
      'Slide a fixed window: each move adds one value and removes one. Start the best at the first full window, because every total could be negative.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Basket of few fruits',
    level: 'Medium',
    pattern: slide,
    say: 'You walk past fruit trees picking one fruit from each, without skipping any. Your basket allows at most `kinds` different kinds. You choose where to start. Return the most fruit you can pick.',
    limits: ['1 ≤ trees.length ≤ 200,000', '1 ≤ kinds ≤ 200,000', '0 ≤ trees[i] ≤ 1,000,000'],
    sig: 'fewFruits(trees: int[], kinds: int) -> int',
    samples: [[[[1, 2, 3, 2, 2], 2], '2, 3, 2, 2.']],
    edges: [
      [[1], 1],
      [[1, 1, 1], 5],
      [[1, 2, 1, 2], 1],
    ],
    random: (r, n) => [r.ints(one(n), 0, 4), r.int(1, 3)],
    scale: (n) => [seq(n, (i) => noise(i, 1000)), 500],
    maxN: 200_000,
    solve: (a, k) => {
      const c = new Map();
      let l = 0;
      let best = 0;
      a.forEach((x, r) => {
        c.set(x, (c.get(x) ?? 0) + 1);
        while (c.size > k) {
          const y = a[l++];
          if (c.get(y) === 1) c.delete(y);
          else c.set(y, c.get(y) - 1);
        }
        best = Math.max(best, r - l + 1);
      });
      return best;
    },
    brute: (a, k) =>
      Math.max(
        ...spans(a.length)
          .filter(([i, j]) => new Set(a.slice(i, j)).size <= k)
          .map(([i, j]) => j - i),
      ),
    hints: [
      'Grow the walk to the right. When does it break the rule?',
      'When there is one kind too many. What fixes it?',
      'Drop fruit from the left until one kind is gone. Counts per kind tell you when.',
    ],
    approach:
      'Keep a window with a count for each kind. Add on the right, and while there are too many kinds remove from the left. Each tree enters and leaves at most once.',
    cost: ['O(n)', 'O(kinds)'],
  }),
  problem({
    title: 'Shortest fundraising streak',
    level: 'Medium',
    pattern: slide,
    say: 'Donations arrive each day. Return the length of the shortest run of days in a row that raised **at least** `goal`, or 0 if none did.',
    limits: [
      '1 ≤ donations.length ≤ 200,000',
      '1 ≤ donations[i] ≤ 10,000',
      '1 ≤ goal ≤ 1,000,000,000',
    ],
    sig: 'shortestStreak(donations: int[], goal: int) -> int',
    samples: [[[[2, 3, 1, 2, 4, 3], 7], '4 + 3.'], [[[1, 1], 5]]],
    edges: [
      [[5], 5],
      [[1, 2, 3], 6],
    ],
    random: (r, n) => [r.ints(one(n), 1, 9), r.int(1, 30)],
    scale: (n) => [new Array(n).fill(3), n],
    maxN: 200_000,
    solve: (a, t) => {
      let l = 0;
      let s = 0;
      let best = Infinity;
      a.forEach((x, r) => {
        s += x;
        while (s >= t) {
          best = Math.min(best, r - l + 1);
          s -= a[l++];
        }
      });
      return best === Infinity ? 0 : best;
    },
    brute: (a, t) => {
      const ok = spans(a.length)
        .filter(([i, j]) => sum(a.slice(i, j)) >= t)
        .map(([i, j]) => j - i);
      return ok.length ? Math.min(...ok) : 0;
    },
    hints: [
      'Donations are always positive. What does adding a day do to the total?',
      'Once you reach the goal, can you do without the earliest day?',
      'Extend to the right until the goal is met, then shrink from the left while it still is, recording each length.',
    ],
    approach:
      'All values are positive, so growing the window raises the total and shrinking lowers it. That makes a two-pointer window valid. With negative values you would need another method.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Repaint the fence',
    level: 'Medium',
    pattern: slide,
    say: 'Each letter is the colour of a fence plank. You may repaint at most `cans` planks any colour. Return the longest run of a single colour you can make.',
    limits: [
      '1 ≤ fence.length ≤ 200,000',
      '0 ≤ cans ≤ fence.length',
      'Uppercase English letters only',
    ],
    sig: 'repaintFence(fence: string, cans: int) -> int',
    samples: [[['AABABBA', 1], 'Repaint one plank to get four in a row.'], [['ABAB', 2]]],
    edges: [
      ['A', 0],
      ['AB', 0],
      ['ABC', 3],
    ],
    random: (r, n) => [r.text(one(n), 'ABC'), r.int(0, Math.min(one(n), 3))],
    scale: (n) => ['ABCD'.repeat(n >> 2), n >> 3],
    maxN: 200_000,
    solve: (s, k) => {
      const c = {};
      let l = 0;
      let top = 0;
      let best = 0;
      for (let r = 0; r < s.length; r++) {
        c[s[r]] = (c[s[r]] ?? 0) + 1;
        top = Math.max(top, c[s[r]]);
        while (r - l + 1 - top > k) c[s[l++]]--;
        best = Math.max(best, r - l + 1);
      }
      return best;
    },
    brute: (s, k) =>
      Math.max(
        ...spans(s.length)
          .filter(([i, j]) => {
            const w = s.slice(i, j);
            return Math.min(...[...w].map((c) => w.length - (w.split(c).length - 1))) <= k;
          })
          .map(([i, j]) => j - i),
      ),
    hints: [
      'For a fixed stretch, which colour should you keep?',
      'The most common one. The rest need repainting, so when is a stretch affordable?',
      'Slide a window while length − most common count is at most `cans`.',
    ],
    approach:
      'A window is affordable when its length minus its most common colour is at most `cans`. The stored maximum count never needs to go down, because only a larger one can improve the answer.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Scrambled code in a stream',
    level: 'Medium',
    pattern: slide,
    say: 'A secret `code` may appear in `stream` with its letters in any order, but always side by side. Return every starting position where it does, in increasing order.',
    limits: ['1 ≤ code.length, stream.length ≤ 100,000', 'Lowercase English letters only'],
    sig: 'findScrambles(stream: string, code: string) -> int[]',
    samples: [[['cbaebabacd', 'abc'], 'cba at 0 and bac at 6.'], [['aa', 'b']]],
    edges: [
      ['a', 'a'],
      ['a', 'ab'],
      ['abab', 'ab'],
    ],
    random: (r, n) => [r.text(one(n), 'ab'), r.text(r.int(1, 3), 'ab')],
    scale: (n) => ['ab'.repeat(n >> 1), 'ab'.repeat(n >> 3)],
    maxN: 100_000,
    solve: (s, p) => {
      const need = new Array(26).fill(0);
      for (const c of p) need[c.charCodeAt(0) - 97]++;
      let off = need.filter((x) => x).length;
      const out = [];
      for (let i = 0; i < s.length; i++) {
        const a = s.charCodeAt(i) - 97;
        if (--need[a] === 0) off--;
        else if (need[a] === -1) off++;
        if (i >= p.length) {
          const b = s.charCodeAt(i - p.length) - 97;
          if (++need[b] === 0) off--;
          else if (need[b] === 1) off++;
        }
        if (i >= p.length - 1 && off === 0) out.push(i - p.length + 1);
      }
      return out;
    },
    brute: (s, p) => {
      const key = (x) => [...x].sort().join('');
      return seq(Math.max(0, s.length - p.length + 1), (i) => i).filter(
        (i) => key(s.slice(i, i + p.length)) === key(p),
      );
    },
    hints: [
      'Every match has the same length. What do matches share besides that?',
      'The same letter counts. How do the counts change when the window moves by one?',
      'Track how many of the 26 letters have the wrong count. Zero wrong means a match.',
    ],
    approach:
      'Slide a window as long as the code and keep the difference in letter counts. Counting how many letters are off makes each check constant time instead of comparing 26 values.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Smallest passage with every letter',
    level: 'Hard',
    pattern: slide,
    say: 'Return the shortest stretch of `book` that contains every letter of `letters`, including repeats. If several are equally short, return the first. Return an empty string if there is none.',
    limits: [
      '1 ≤ book.length, letters.length ≤ 100,000',
      'English letters, capitals are different',
    ],
    sig: 'smallestPassage(book: string, letters: string) -> string',
    samples: [[['ADOBECODEBANC', 'ABC']], [['a', 'aa'], 'There is only one a.']],
    edges: [
      ['a', 'a'],
      ['ab', 'b'],
      ['bba', 'ab'],
    ],
    random: (r, n) => [r.text(one(n), 'abc'), r.text(r.int(1, 3), 'abc')],
    scale: (n) => [`${'ab'.repeat((n >> 1) - 1)}cc`, 'abc'],
    maxN: 100_000,
    solve: (s, t) => {
      const need = {};
      for (const c of t) need[c] = (need[c] ?? 0) + 1;
      let miss = t.length;
      let l = 0;
      let best = [0, Infinity];
      for (let r = 0; r < s.length; r++) {
        if (need[s[r]] > 0) miss--;
        if (s[r] in need) need[s[r]]--;
        while (!miss) {
          if (r - l + 1 < best[1]) best = [l, r - l + 1];
          if (s[l] in need && ++need[s[l]] > 0) miss++;
          l++;
        }
      }
      return best[1] === Infinity ? '' : s.slice(best[0], best[0] + best[1]);
    },
    brute: (s, t) => {
      const has = (w) => {
        const left = [...w];
        return [...t].every((c) => {
          const i = left.indexOf(c);
          if (i < 0) return false;
          left.splice(i, 1);
          return true;
        });
      };
      for (let k = 1; k <= s.length; k++)
        for (let i = 0; i + k <= s.length; i++)
          if (has(s.slice(i, i + k))) return s.slice(i, i + k);
      return '';
    },
    hints: [
      'Grow a window until it has everything. What next?',
      'Shrink it from the left for as long as it still has everything.',
      'Keep counts of what is still needed and one number for how many letters are missing. Surplus letters make a count negative.',
    ],
    approach:
      'Extend the right side until nothing is missing, then pull in the left side while that stays true, saving the shortest window. Letting counts go negative records surplus, so removing a spare letter costs nothing.',
    cost: ['O(n + m)', 'O(1)'],
  }),
  problem({
    title: 'Longest streak with freezes',
    level: 'Medium',
    pattern: slide,
    say: 'A habit app marks each day `1` for done and `0` for missed. You can use at most `freezes` freezes, each covering one missed day. Return the longest streak you can show.',
    limits: ['1 ≤ days.length ≤ 200,000', '0 ≤ freezes ≤ days.length'],
    sig: 'streakWithFreezes(days: int[], freezes: int) -> int',
    samples: [[[[1, 1, 0, 0, 1, 1, 1, 0, 1], 1], 'Cover the 0 near the end.']],
    edges: [
      [[0], 0],
      [[0], 1],
      [[1, 1], 0],
    ],
    random: (r, n) => [r.ints(one(n), 0, 1), r.int(0, Math.min(3, one(n)))],
    scale: (n) => [seq(n, (i) => i % 2), n >> 2],
    maxN: 200_000,
    solve: (a, k) => {
      let l = 0;
      let z = 0;
      let best = 0;
      a.forEach((x, r) => {
        if (!x) z++;
        while (z > k) if (!a[l++]) z--;
        best = Math.max(best, r - l + 1);
      });
      return best;
    },
    brute: (a, k) =>
      Math.max(
        0,
        ...spans(a.length)
          .filter(([i, j]) => a.slice(i, j).filter((x) => !x).length <= k)
          .map(([i, j]) => j - i),
      ),
    hints: [
      'Say it without freezes: which stretches are allowed?',
      'Those with at most `freezes` zeros.',
      'Slide a window counting zeros. When there are too many, move the left edge past one.',
    ],
    approach:
      'The question is really "the longest stretch with at most k zeros", which a sliding window with one counter answers.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Combo multiplier',
    level: 'Medium',
    pattern: slide,
    say: 'Each move in a game has a multiplier. Return how many non-empty runs of moves in a row have a product **strictly less** than `cap`.',
    limits: ['1 ≤ moves.length ≤ 60,000', '1 ≤ moves[i] ≤ 1,000', '0 ≤ cap ≤ 1,000,000'],
    sig: 'combosUnder(moves: int[], cap: int) -> int',
    samples: [[[[10, 5, 2, 6], 100]], [[[1, 2], 0]]],
    edges: [
      [[1], 1],
      [[1], 2],
      [[5, 5], 25],
    ],
    random: (r, n) => [r.ints(one(n), 1, 6), r.int(0, 60)],
    scale: (n) => [new Array(n).fill(1), 2],
    maxN: 60_000,
    solve: (a, k) => {
      if (k < 2) return 0;
      let l = 0;
      let p = 1;
      let c = 0;
      a.forEach((x, r) => {
        p *= x;
        while (p >= k) p /= a[l++];
        c += r - l + 1;
      });
      return c;
    },
    brute: (a, k) =>
      spans(a.length).filter(([i, j]) => a.slice(i, j).reduce((x, y) => x * y, 1) < k).length,
    hints: [
      'If a run is under the cap, what about its shorter parts?',
      'For each last move, count how far left you can go.',
      'Keep the longest valid window ending here. Every start inside it works, so add its length. Watch out for a cap of 0 or 1.',
    ],
    approach:
      'Multipliers are at least 1, so the product only shrinks when the left edge moves. The number of valid runs ending at a move equals the window length.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Exactly this many guests',
    level: 'Hard',
    pattern: slide,
    say: 'A log lists the guest who entered at each moment. Return how many stretches of the log contain **exactly** `guests` different guests.',
    limits: ['1 ≤ log.length ≤ 50,000', '1 ≤ log[i], guests ≤ log.length'],
    sig: 'exactlyGuests(log: int[], guests: int) -> int',
    samples: [[[[1, 2, 1, 2, 3], 2]], [[[1, 2, 1, 3, 4], 3]]],
    edges: [
      [[1], 1],
      [[1, 1], 2],
      [[1, 1, 1], 1],
    ],
    random: (r, n) => {
      const k = one(n);
      return [r.ints(k, 1, Math.min(k, 4)), r.int(1, Math.min(k, 4))];
    },
    scale: (n) => [seq(n, (i) => 1 + noise(i, Math.min(n, 200))), 100],
    maxN: 50_000,
    solve: (a, k) => {
      const most = (m) => {
        const c = new Map();
        let l = 0;
        let out = 0;
        a.forEach((x, r) => {
          c.set(x, (c.get(x) ?? 0) + 1);
          while (c.size > m) {
            const y = a[l++];
            if (c.get(y) === 1) c.delete(y);
            else c.set(y, c.get(y) - 1);
          }
          out += r - l + 1;
        });
        return out;
      };
      return most(k) - most(k - 1);
    },
    brute: (a, k) => spans(a.length).filter(([i, j]) => new Set(a.slice(i, j)).size === k).length,
    hints: [
      '"Exactly" is awkward for a window, because both growing and shrinking can break it.',
      '"At most" is easy. How do you get from one to the other?',
      'Exactly k = at most k − at most k − 1. Each window ending at r adds its length.',
    ],
    approach:
      'Count stretches with at most `k` guests and subtract those with at most `k − 1`. Each count is one ordinary sliding window.',
    cost: ['O(n)', 'O(k)'],
  }),
  problem({
    title: 'Loudest in the window',
    level: 'Hard',
    pattern: slide,
    say: 'A meter shows the loudest of the last `span` readings. Return what it shows once it has `span` readings, and after each new one.',
    limits: ['1 ≤ span ≤ readings.length ≤ 200,000', '−10,000 ≤ readings[i] ≤ 10,000'],
    sig: 'loudestInWindow(readings: int[], span: int) -> int[]',
    samples: [[[[1, 3, -1, -3, 5, 3], 3]]],
    edges: [
      [[1], 1],
      [[2, 1], 2],
      [[1, 1, 1], 2],
    ],
    random: (r, n) => [r.ints(one(n), -9, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => 10_000 - Math.floor((i * 20_000) / n)), n >> 1],
    maxN: 200_000,
    solve: (a, k) => {
      const q = [];
      let h = 0;
      const out = [];
      a.forEach((x, i) => {
        while (q.length > h && a[q.at(-1)] <= x) q.pop();
        q.push(i);
        if (q[h] <= i - k) h++;
        if (i >= k - 1) out.push(a[q[h]]);
      });
      return out;
    },
    brute: (a, k) => seq(a.length - k + 1, (i) => Math.max(...a.slice(i, i + k))),
    hints: [
      'A new loud reading arrives. Which older readings can never be shown again?',
      'All quieter ones before it. What order do the rest have?',
      'Keep a queue of positions with falling loudness. Drop quieter ones from the back and expired ones from the front.',
    ],
    approach:
      'A quieter, older reading will never be the maximum again, so remove it. The queue stays in falling order and its front is the answer. Each position enters and leaves once.',
    cost: ['O(n)', 'O(span)'],
  }),
  problem({
    title: 'Cards from both ends',
    level: 'Medium',
    pattern: slide,
    say: 'Cards lie in a row. You take exactly `picks` cards, each from the left end or the right end. Return the largest total you can take.',
    limits: ['1 ≤ picks ≤ cards.length ≤ 200,000', '1 ≤ cards[i] ≤ 10,000'],
    sig: 'cardsFromEnds(cards: int[], picks: int) -> int',
    samples: [[[[1, 2, 3, 4, 5, 6, 1], 3], '1, 6 and 5 from the right.']],
    edges: [
      [[4], 1],
      [[2, 2, 2], 2],
      [[9, 7, 7, 9], 4],
    ],
    random: (r, n) => [r.ints(one(n), 1, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => 1 + noise(i, 9999)), n >> 1],
    maxN: 200_000,
    solve: (a, k) => {
      let s = sum(a.slice(0, k));
      let best = s;
      for (let i = 1; i <= k; i++) {
        s += a[a.length - i] - a[k - i];
        best = Math.max(best, s);
      }
      return best;
    },
    brute: (a, k) => {
      const go = (l, r, left) =>
        left ? Math.max(a[l] + go(l + 1, r, left - 1), a[r] + go(l, r - 1, left - 1)) : 0;
      return go(0, a.length - 1, k);
    },
    hints: [
      'The order of taking does not matter. What decides the total?',
      'How many come from the left. What do the cards you leave behind look like?',
      'They are one block of n − k in the middle. Find the smallest such block, or swap cards one at a time from left to right.',
    ],
    approach:
      'The cards left behind form one block of fixed length, so slide that window to find its smallest sum. The same thing seen from the ends is to start with `k` from the left and trade them one by one for cards on the right.',
    cost: ['O(k)', 'O(1)'],
  }),
  problem({
    title: 'Steady temperature stretch',
    level: 'Hard',
    pattern: slide,
    say: 'A stretch of readings is steady when its hottest and coldest differ by at most `limit`. Return the length of the longest steady stretch.',
    limits: [
      '1 ≤ readings.length ≤ 100,000',
      '−1,000,000 ≤ readings[i] ≤ 1,000,000',
      '0 ≤ limit ≤ 2,000,000',
    ],
    sig: 'steadyStretch(readings: int[], limit: int) -> int',
    samples: [[[[8, 2, 4, 7], 4], '2 and 4, or 4 and 7.'], [[[4, 2, 2, 2, 4, 4, 2, 2], 0]]],
    edges: [
      [[1], 0],
      [[1, 2], 0],
      [[5, 5], 0],
    ],
    random: (r, n) => [r.ints(one(n), 0, 9), r.int(0, 6)],
    scale: (n) => [seq(n, (i) => noise(i, 1000)), 990],
    maxN: 100_000,
    solve: (a, t) => {
      const hi = [];
      const lo = [];
      let hh = 0;
      let lh = 0;
      let l = 0;
      let best = 0;
      a.forEach((x, i) => {
        while (hi.length > hh && a[hi.at(-1)] < x) hi.pop();
        while (lo.length > lh && a[lo.at(-1)] > x) lo.pop();
        hi.push(i);
        lo.push(i);
        while (a[hi[hh]] - a[lo[lh]] > t) {
          l++;
          if (hi[hh] < l) hh++;
          if (lo[lh] < l) lh++;
        }
        best = Math.max(best, i - l + 1);
      });
      return best;
    },
    brute: (a, t) =>
      Math.max(
        ...spans(a.length)
          .filter(([i, j]) => Math.max(...a.slice(i, j)) - Math.min(...a.slice(i, j)) <= t)
          .map(([i, j]) => j - i),
      ),
    hints: [
      'A window works here, but it needs its hottest and coldest at all times.',
      'You can keep the maximum of a moving window in a queue. What about the minimum?',
      'Keep two queues, one falling and one rising. While the fronts differ too much, move the left edge.',
    ],
    approach:
      'Two monotonic queues give the maximum and minimum of the window in constant time. Shrink from the left while they are too far apart.',
    cost: ['O(n)', 'O(n)'],
  }),
];
