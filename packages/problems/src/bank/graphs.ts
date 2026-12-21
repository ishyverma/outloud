import type { Problem } from '../types.ts';

const around = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const;

export const lakes: Problem = {
  slug: 'count-the-lakes',
  title: 'Count the lakes',
  difficulty: 'Medium',
  pattern: 'Graphs',
  companies: ['amazon', 'google', 'meta', 'microsoft'],
  statement: `A satellite image is a grid where \`1\` is water and \`0\` is land. Water cells that share a **side** belong to the same lake; touching at a corner doesn't count.

Return the number of lakes.`,
  constraints: ['1 ≤ rows, columns ≤ 300', 'Every cell is 0 or 1'],
  signature: { name: 'countLakes', params: [{ name: 'image', type: 'int[][]' }], returns: 'int' },
  samples: [
    {
      input: [
        [
          [1, 1, 0],
          [0, 0, 1],
          [1, 0, 1],
        ],
      ],
      note: 'Top left, right side and bottom left.',
    },
    { input: [[[0, 0]]] },
  ],
  edges: [
    [[[1]]],
    [[[0]]],
    [
      [
        [1, 0],
        [0, 1],
      ],
    ],
    [
      [
        [1, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
      ],
    ],
  ],
  random: (r, n) => {
    const w = r.int(1, Math.max(1, Math.min(8, n)));
    return [Array.from({ length: r.int(1, Math.max(1, Math.min(8, n))) }, () => r.ints(w, 0, 1))];
  },
  scale: (n) => {
    const side = Math.max(1, Math.floor(Math.sqrt(n)));
    return [Array.from({ length: side }, () => new Array(side).fill(1))];
  },
  maxN: 90_000,
  targetGrowth: 1,
  solve: (image: number[][]) => {
    const g = image.map((row) => [...row]);
    let lakes = 0;
    for (let r = 0; r < g.length; r++)
      for (let c = 0; c < (g[0] as number[]).length; c++) {
        if (g[r]?.[c] !== 1) continue;
        lakes++;
        const stack: [number, number][] = [[r, c]];
        (g[r] as number[])[c] = 0;
        while (stack.length) {
          const [y, x] = stack.pop() as [number, number];
          for (const [dy, dx] of around)
            if (g[y + dy]?.[x + dx] === 1) {
              (g[y + dy] as number[])[x + dx] = 0;
              stack.push([y + dy, x + dx]);
            }
        }
      }
    return lakes;
  },
  brute: (image: number[][]) => {
    const id = image.map((row, r) => row.map((v, c) => (v ? r * 1000 + c : -1)));
    for (let changed = true; changed; ) {
      changed = false;
      for (let r = 0; r < id.length; r++)
        for (let c = 0; c < (id[0] as number[]).length; c++)
          for (const [dy, dx] of around) {
            const a = id[r]?.[c] as number;
            const b = id[r + dy]?.[c + dx] ?? -1;
            if (a >= 0 && b >= 0 && b < a) {
              (id[r] as number[])[c] = b;
              changed = true;
            }
          }
    }
    return new Set(id.flat().filter((x) => x >= 0)).size;
  },
  hints: [
    'You find a water cell you have not seen. What should you do before continuing the scan?',
    'Visit the whole lake so it is never counted again. The grid is a graph whose edges you never have to build.',
    'Scan every cell. On unvisited water, add one and flood outward in four directions, marking each cell as you add it.',
  ],
  approach: `Treat cells as graph nodes joined by shared sides. Each time the scan meets unvisited water, a new lake begins, and a flood fill marks all of it.

Mark a cell when you **add** it to the queue or stack, not when you take it out. Otherwise the same cell is added several times. Recursion can go 90,000 calls deep here, so an explicit stack is safer.`,
  complexity: { time: 'O(rows × columns)', space: 'O(rows × columns)' },
};

export const warehouseRobot: Problem = {
  slug: 'robot-to-the-dock',
  title: 'Robot to the dock',
  difficulty: 'Medium',
  pattern: 'Graphs',
  companies: ['amazon', 'google'],
  statement: `A robot starts in the top-left cell of a warehouse and must reach the dock in the bottom-right cell. \`0\` is open floor and \`1\` is a shelf. It moves one cell up, down, left or right at a time.

Return the fewest moves needed, or \`-1\` if it can't get there. The start or the dock may itself be blocked.`,
  constraints: ['1 ≤ rows, columns ≤ 300', 'Every cell is 0 or 1'],
  signature: { name: 'fewestMoves', params: [{ name: 'floor', type: 'int[][]' }], returns: 'int' },
  samples: [
    {
      input: [
        [
          [0, 1, 0],
          [0, 0, 0],
          [1, 1, 0],
        ],
      ],
    },
    {
      input: [
        [
          [0, 1],
          [1, 0],
        ],
      ],
    },
  ],
  edges: [
    [[[0]]],
    [[[1]]],
    [
      [
        [0, 0],
        [0, 1],
      ],
    ],
    [
      [
        [1, 0],
        [0, 0],
      ],
    ],
  ],
  random: (r, n) => {
    const w = r.int(1, Math.max(1, Math.min(6, n)));
    return [
      Array.from({ length: r.int(1, Math.max(1, Math.min(6, n))) }, () =>
        Array.from({ length: w }, () => (r.int(0, 3) ? 0 : 1)),
      ),
    ];
  },
  scale: (n) => {
    const side = Math.max(1, Math.floor(Math.sqrt(n)));
    return [Array.from({ length: side }, () => new Array(side).fill(0))];
  },
  maxN: 90_000,
  targetGrowth: 1,
  solve: (floor: number[][]) => {
    const h = floor.length;
    const w = (floor[0] as number[]).length;
    if (floor[0]?.[0] || floor[h - 1]?.[w - 1]) return -1;
    const dist = floor.map((row) => row.map(() => -1));
    (dist[0] as number[])[0] = 0;
    const queue: [number, number][] = [[0, 0]];
    for (const [y, x] of queue)
      for (const [dy, dx] of around)
        if (floor[y + dy]?.[x + dx] === 0 && dist[y + dy]?.[x + dx] === -1) {
          (dist[y + dy] as number[])[x + dx] = (dist[y]?.[x] as number) + 1;
          queue.push([y + dy, x + dx]);
        }
    return dist[h - 1]?.[w - 1];
  },
  brute: (floor: number[][]) => {
    const far = 1e9;
    const d = floor.map((row) => row.map(() => far));
    if (floor[0]?.[0] === 0) (d[0] as number[])[0] = 0;
    for (let round = 0; round < d.flat().length; round++)
      for (let y = 0; y < d.length; y++)
        for (let x = 0; x < (d[0] as number[]).length; x++)
          if (floor[y]?.[x] === 0)
            for (const [dy, dx] of around)
              (d[y] as number[])[x] = Math.min(
                d[y]?.[x] as number,
                (d[y + dy]?.[x + dx] ?? far) + 1,
              );
    const end = d.at(-1)?.at(-1) as number;
    return end >= far ? -1 : end;
  },
  hints: [
    'Depth-first search will find a path. What does it not promise about that path?',
    'Every move costs the same. Which traversal reaches cells in order of distance?',
    'Breadth-first search from the start. Mark cells as you queue them. The first time you reach the dock is the fewest moves.',
  ],
  approach: `With equal move costs, breadth-first search reaches every cell in order of distance, so the first arrival at the dock is optimal. Check the start and the dock before you begin; a 1×1 warehouse needs zero moves.

If moves had different costs, you would switch to Dijkstra. That is a common follow-up question.`,
  complexity: { time: 'O(rows × columns)', space: 'O(rows × columns)' },
};

export const buildOrder: Problem = {
  slug: 'build-order',
  title: 'Build order',
  difficulty: 'Medium',
  pattern: 'Graphs',
  companies: ['google', 'amazon', 'meta', 'microsoft'],
  statement: `A project has \`n\` packages numbered \`0\` to \`n - 1\`. Each entry \`[a, b]\` in \`needs\` says package \`a\` needs package \`b\` built first.

Return an order that builds everything. **Any valid order is accepted.** If the packages need each other in a circle, return an empty list.`,
  constraints: [
    '1 ≤ n ≤ 20,000',
    '0 ≤ needs.length ≤ 50,000',
    'Entries may repeat, and a package may list itself',
  ],
  signature: {
    name: 'buildOrder',
    params: [
      { name: 'n', type: 'int' },
      { name: 'needs', type: 'int[][]' },
    ],
    returns: 'int[]',
  },
  samples: [
    {
      input: [
        4,
        [
          [1, 0],
          [2, 0],
          [3, 1],
          [3, 2],
        ],
      ],
      note: '[0, 2, 1, 3] is accepted as well.',
    },
    {
      input: [
        2,
        [
          [0, 1],
          [1, 0],
        ],
      ],
      note: 'Each needs the other.',
    },
  ],
  edges: [
    [1, []],
    [1, [[0, 0]]],
    [3, []],
    [
      2,
      [
        [1, 0],
        [1, 0],
      ],
    ],
    [
      3,
      [
        [0, 1],
        [1, 2],
      ],
    ],
  ],
  random: (r, size) => {
    const n = Math.max(1, Math.min(8, size));
    const acyclic = r.int(0, 3) > 0;
    const order = r.shuffle(Array.from({ length: n }, (_, i) => i));
    const needs: number[][] = [];
    for (let i = r.int(0, n * 2); i > 0; i--) {
      const x = r.int(0, n - 1);
      const y = r.int(0, n - 1);
      if (!acyclic) needs.push([x, y]);
      else if (x !== y)
        needs.push([order[Math.max(x, y)] as number, order[Math.min(x, y)] as number]);
    }
    return [n, needs];
  },
  scale: (n) => [Math.max(1, n), Array.from({ length: Math.max(0, n - 1) }, (_, i) => [i, i + 1])],
  maxN: 20_000,
  targetGrowth: 1,
  solve: (n: number, needs: number[][]) => {
    const after: number[][] = Array.from({ length: n }, () => []);
    const waiting = new Array<number>(n).fill(0);
    for (const [a, b] of needs as [number, number][]) {
      after[b]?.push(a);
      (waiting[a] as number)++;
    }
    const order = waiting.flatMap((w, i) => (w === 0 ? [i] : []));
    for (const b of order)
      for (const a of after[b] as number[]) if (--(waiting[a] as number) === 0) order.push(a);
    return order.length === n ? order : [];
  },
  brute: (n: number, needs: number[][]) => {
    const done: number[] = [];
    while (done.length < n) {
      let next = -1;
      for (let i = 0; i < n && next < 0; i++)
        if (!done.includes(i) && needs.every(([a, b]) => a !== i || done.includes(b as number)))
          next = i;
      if (next < 0) return [];
      done.push(next);
    }
    return done;
  },
  check: ([n, needs], got, expected) => {
    if (!Array.isArray(got)) return false;
    if ((expected as number[]).length === 0) return got.length === 0;
    const at = new Map<unknown, number>(got.map((p, i) => [p, i]));
    if (got.length !== n || at.size !== n) return false;
    for (let i = 0; i < (n as number); i++) if (!at.has(i)) return false;
    return (needs as number[][]).every(([a, b]) => (at.get(b) as number) < (at.get(a) as number));
  },
  hints: [
    'Which packages can you build right now, before anything else?',
    'After building one, which others might have become ready? What would you count to know?',
    'Count unmet needs per package. Queue those at zero, build one, lower the counts of its dependants, repeat. If you build fewer than n, there is a circle.',
  ],
  approach: `This is topological sorting. Kahn's algorithm keeps a count of unmet needs for each package. Packages at zero are ready; building one lowers the count of everything that needs it.

If a circle exists, its packages never reach zero, so an order shorter than \`n\` proves it. You get cycle detection for free.`,
  complexity: { time: 'O(n + needs)', space: 'O(n + needs)' },
};
