import type { Problem } from '../types.ts';

export const rotatedShelf: Problem = {
  slug: 'the-shifted-shelf',
  title: 'The shifted shelf',
  difficulty: 'Medium',
  pattern: 'Binary search',
  companies: ['amazon', 'google', 'meta', 'microsoft'],
  statement: `Files stood in increasing order of ID until someone moved a block from the front to the back. So \`[1, 3, 5, 8]\` might now be \`[5, 8, 1, 3]\`. All IDs are different.

Return the position of \`wanted\`, or \`-1\` if it is missing. Aim for **O(log n)**.`,
  constraints: ['1 ≤ ids.length ≤ 200,000', '−1,000,000 ≤ ids[i], wanted ≤ 1,000,000'],
  signature: {
    name: 'findFile',
    params: [
      { name: 'ids', type: 'int[]' },
      { name: 'wanted', type: 'int' },
    ],
    returns: 'int',
  },
  samples: [{ input: [[5, 8, 1, 3], 1] }, { input: [[5, 8, 1, 3], 4] }],
  edges: [
    [[1], 1],
    [[1], 0],
    [[3, 1], 1],
    [[1, 3], 3],
    [[4, 5, 1, 2, 3], 3],
  ],
  random: (r, n) => {
    const ids = [...new Set(r.ints(Math.max(1, n), -20, 20))].sort((a, b) => a - b);
    const k = r.int(0, ids.length - 1);
    const shelf = [...ids.slice(k), ...ids.slice(0, k)];
    return [shelf, r.int(0, 1) ? (shelf[r.int(0, shelf.length - 1)] as number) : r.int(-20, 20)];
  },
  scale: (n) => {
    const k = Math.floor(n / 3);
    return [Array.from({ length: Math.max(1, n) }, (_, i) => ((i + k) % Math.max(1, n)) * 2), 1];
  },
  maxN: 200_000,
  targetGrowth: 0,
  solve: (ids: number[], wanted: number) => {
    let lo = 0;
    let hi = ids.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const m = ids[mid] as number;
      if (m === wanted) return mid;
      if ((ids[lo] as number) <= m) {
        if ((ids[lo] as number) <= wanted && wanted < m) hi = mid - 1;
        else lo = mid + 1;
      } else if (m < wanted && wanted <= (ids[hi] as number)) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  },
  brute: (ids: number[], wanted: number) => ids.indexOf(wanted),
  hints: [
    'Cut the shelf in half anywhere. What can you say about at least one of the halves?',
    'One half is always in order. You can tell which by comparing its two ends.',
    'Find the ordered half. If `wanted` lies between its ends, search there. Otherwise search the other half.',
  ],
  approach: `The break point can only be in one half, so the other half is always sorted. Compare \`ids[lo]\` with \`ids[mid]\` to find the sorted half, check whether \`wanted\` falls in its range, and discard the half that can't contain it.

Use \`<=\` when comparing \`ids[lo]\` with \`ids[mid]\`. With two elements left, \`lo\` equals \`mid\`, and a strict comparison picks the wrong half.`,
  complexity: { time: 'O(log n)', space: 'O(1)' },
};

export const smallestTruck: Problem = {
  slug: 'smallest-truck',
  title: 'The smallest truck',
  difficulty: 'Medium',
  pattern: 'Binary search',
  companies: ['amazon', 'google'],
  statement: `Parcels leave a depot **in the given order**, one truckload a day. \`weights[i]\` is the weight of parcel \`i\`. A day's load can't exceed the truck's capacity.

Return the smallest capacity that clears the depot within \`days\` days.`,
  constraints: ['1 ≤ days ≤ weights.length ≤ 50,000', '1 ≤ weights[i] ≤ 500'],
  signature: {
    name: 'smallestCapacity',
    params: [
      { name: 'weights', type: 'int[]' },
      { name: 'days', type: 'int' },
    ],
    returns: 'int',
  },
  samples: [
    {
      input: [[4, 2, 6, 3, 5], 3],
      note: '[4, 2], [6, 3] and [5] need capacity 9. With 8 it takes four days.',
    },
    { input: [[7, 1], 1] },
  ],
  edges: [
    [[1], 1],
    [[5, 5, 5], 3],
    [[1, 1, 9], 2],
    [[9, 1, 1], 2],
  ],
  random: (r, n) => {
    const w = r.ints(Math.max(1, n), 1, 9);
    return [w, r.int(1, w.length)];
  },
  scale: (n) => [
    Array.from({ length: Math.max(1, n) }, (_, i) => ((i * 7919) % 500) + 1),
    Math.max(1, Math.floor(n / 10)),
  ],
  maxN: 50_000,
  targetGrowth: 1,
  solve: (weights: number[], days: number) => {
    let lo = weights.reduce((a, b) => Math.max(a, b), 0);
    let hi = weights.reduce((a, b) => a + b, 0);
    while (lo < hi) {
      const cap = (lo + hi) >> 1;
      let used = 1;
      let load = 0;
      for (const w of weights) {
        if (load + w > cap) {
          used++;
          load = 0;
        }
        load += w;
      }
      if (used <= days) hi = cap;
      else lo = cap + 1;
    }
    return lo;
  },
  brute: (weights: number[], days: number) => {
    const best = (i: number, d: number): number => {
      if (i === weights.length) return 0;
      if (d === 0) return Number.POSITIVE_INFINITY;
      let load = 0;
      let out = Number.POSITIVE_INFINITY;
      for (let j = i; j < weights.length; j++) {
        load += weights[j] as number;
        out = Math.min(out, Math.max(load, best(j + 1, d - 1)));
      }
      return out;
    };
    return best(0, days);
  },
  hints: [
    'If a truck of capacity 40 is enough, what do you know about 41?',
    'The answers form a line of "too small" followed by "big enough". You are looking for the border.',
    'Binary search capacities from the heaviest parcel to the total weight. Check each one by loading greedily and counting days.',
  ],
  approach: `Search over **answers** instead of positions. Feasibility is monotonic: if a capacity works, every larger one works. Checking one capacity is a greedy pass that starts a new day when the next parcel doesn't fit.

The lower bound is the heaviest parcel, not 1. Below that, one parcel can never ship and the greedy count is meaningless.`,
  complexity: { time: 'O(n log W), W the total weight', space: 'O(1)' },
};

export const kthLoudest: Problem = {
  slug: 'kth-loudest',
  title: 'Kth loudest',
  difficulty: 'Medium',
  pattern: 'Heaps',
  companies: ['meta', 'amazon', 'microsoft'],
  statement: `\`levels\` holds sound readings in no particular order. Return the \`k\`-th loudest reading. Repeated readings each count, so in \`[9, 9, 4]\` the second loudest is \`9\`.`,
  constraints: ['1 ≤ k ≤ levels.length ≤ 200,000', '−1,000,000 ≤ levels[i] ≤ 1,000,000'],
  signature: {
    name: 'kthLoudest',
    params: [
      { name: 'levels', type: 'int[]' },
      { name: 'k', type: 'int' },
    ],
    returns: 'int',
  },
  samples: [{ input: [[3, 9, 4, 9, 1], 2] }, { input: [[3, 9, 4, 9, 1], 4] }],
  edges: [
    [[1], 1],
    [[2, 1], 2],
    [[-5, -9], 1],
    [[7, 7, 7], 3],
  ],
  random: (r, n) => {
    const a = r.ints(Math.max(1, n), -9, 9);
    return [a, r.int(1, a.length)];
  },
  scale: (n) => [
    Array.from({ length: Math.max(1, n) }, (_, i) => i),
    Math.max(1, Math.floor(n / 2)),
  ],
  maxN: 200_000,
  targetGrowth: 1,
  solve: (levels: number[], k: number) => [...levels].sort((a, b) => b - a)[k - 1],
  brute: (levels: number[], k: number) =>
    levels.find(
      (x) => levels.filter((y) => y > x).length < k && levels.filter((y) => y >= x).length >= k,
    ),
  hints: [
    'Sorting solves it. What does sorting compute that nobody asked for?',
    'Imagine a leaderboard with exactly k places. When does a new reading get on, and who falls off?',
    'Keep a min-heap of size k. Push each reading, pop when the heap exceeds k, and the top is the answer.',
  ],
  approach: `Sorting is O(n log n) and is a fair first answer. A min-heap capped at \`k\` holds the k loudest so far, and its top is the k-th: O(n log k), and it works on a stream. Quickselect averages O(n), but needs a random pivot to avoid O(n²) on sorted input.`,
  complexity: { time: 'O(n log k)', space: 'O(k)' },
};

export const mergeBookings: Problem = {
  slug: 'one-room-many-bookings',
  title: 'One room, many bookings',
  difficulty: 'Medium',
  pattern: 'Intervals',
  companies: ['google', 'meta', 'amazon', 'microsoft'],
  statement: `Each booking is \`[start, end]\`, both included. Combine every group of bookings that overlap **or touch at an endpoint**, and return the combined bookings sorted by start.`,
  constraints: ['1 ≤ bookings.length ≤ 50,000', '0 ≤ start ≤ end ≤ 1,000,000'],
  signature: {
    name: 'combineBookings',
    params: [{ name: 'bookings', type: 'int[][]' }],
    returns: 'int[][]',
  },
  samples: [
    {
      input: [
        [
          [6, 9],
          [1, 3],
          [2, 5],
        ],
      ],
      note: '[1, 3] and [2, 5] overlap.',
    },
    {
      input: [
        [
          [1, 4],
          [4, 6],
        ],
      ],
      note: 'They touch at 4.',
    },
  ],
  edges: [
    [[[0, 0]]],
    [
      [
        [1, 10],
        [2, 3],
      ],
    ],
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
    [
      [
        [5, 5],
        [5, 5],
      ],
    ],
  ],
  random: (r, n) => [
    Array.from({ length: Math.max(1, n) }, () => {
      const s = r.int(0, 25);
      return [s, s + r.int(0, 5)];
    }),
  ],
  scale: (n) => [
    Array.from({ length: Math.max(1, n) }, (_, i) => {
      const s = ((i * 7919) % Math.max(1, n)) * 3;
      return [s, s + 1];
    }),
  ],
  maxN: 50_000,
  targetGrowth: 1,
  solve: (bookings: number[][]) => {
    const out: number[][] = [];
    for (const [s, e] of [...bookings].sort((a, b) => (a[0] as number) - (b[0] as number)) as [
      number,
      number,
    ][]) {
      const last = out.at(-1);
      if (last && s <= (last[1] as number)) last[1] = Math.max(last[1] as number, e);
      else out.push([s, e]);
    }
    return out;
  },
  brute: (bookings: number[][]) => {
    const list = bookings.map((b) => [...b]);
    for (let merged = true; merged; ) {
      merged = false;
      outer: for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const [a, b] = [list[i] as number[], list[j] as number[]];
          if ((a[0] as number) <= (b[1] as number) && (b[0] as number) <= (a[1] as number)) {
            list[i] = [
              Math.min(a[0] as number, b[0] as number),
              Math.max(a[1] as number, b[1] as number),
            ];
            list.splice(j, 1);
            merged = true;
            break outer;
          }
        }
    }
    return list.sort((a, b) => (a[0] as number) - (b[0] as number));
  },
  hints: [
    'What makes this awkward is that a booking could overlap with any other. What order would make that local?',
    'Sort by start. Now a booking can only join the group you are currently building.',
    'If the next start is at or before the current end, set the end to the larger of the two ends. Otherwise begin a new group.',
  ],
  approach: `After sorting by start, a booking either joins the current group or begins a new one, so one pass is enough.

Extend with \`max(current end, new end)\`. Copying the new end shrinks the group when a short booking sits inside a long one, as in \`[1, 10], [2, 3]\`.`,
  complexity: { time: 'O(n log n)', space: 'O(n)' },
};
