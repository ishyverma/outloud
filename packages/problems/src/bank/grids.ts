// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { byList, grid, Heap, letters, noise, one, perms, seq, sum, two, up } from './kit.ts';

const graphs = 'Graphs';
const matrix = 'Matrix';
const around = (i, j) => [
  [i + 1, j],
  [i - 1, j],
  [i, j + 1],
  [i, j - 1],
];
const inside = (g, i, j) => i >= 0 && j >= 0 && i < g.length && j < g[0].length;
const box = (r, n) => [Math.min(14, one(n >> 1)), r.int(1, Math.min(14, one(n)))];
/** Random links between n points, without repeats or self-links. */
const links = (r, n, count) => {
  const m = new Map();
  for (let i = 0; i < count && n > 1; i++) {
    const a = r.int(0, n - 2);
    const b = r.int(a + 1, n - 1);
    m.set(`${a},${b}`, [a, b]);
  }
  return [...m.values()];
};
const nextTo = (n, e, oneWay = false) => {
  const g = seq(n, () => []);
  for (const [a, b, w = 1] of e) {
    g[a].push([b, w]);
    if (!oneWay) g[b].push([a, w]);
  }
  return g;
};
const finder = (n) => {
  const p = seq(n, (i) => i);
  const find = (x) => {
    while (p[x] !== x) {
      p[x] = p[p[x]];
      x = p[x];
    }
    return x;
  };
  return {
    find,
    join: (a, b) => {
      const [x, y] = [find(a), find(b)];
      p[x] = y;
      return x !== y;
    },
  };
};
/** All shortest distances, the slow and simple way. */
const floyd = (n, e, oneWay) => {
  const d = seq(n, (i) => seq(n, (j) => (i === j ? 0 : Infinity)));
  for (const [a, b, w = 1] of e) {
    d[a][b] = Math.min(d[a][b], w);
    if (!oneWay) d[b][a] = Math.min(d[b][a], w);
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  return d;
};
/** Regions of a grid as lists of cells, joined one pair at a time. */
const regions = (g, same) => {
  const w = g[0].length;
  const f = finder(g.length * w);
  const cells = g.flatMap((row, i) => row.map((_, j) => [i, j]));
  for (const [i, j] of cells)
    for (const [a, b] of around(i, j))
      if (inside(g, a, b) && same(g[i][j], g[a][b])) f.join(i * w + j, a * w + b);
  const m = new Map();
  for (const [i, j] of cells) {
    const k = f.find(i * w + j);
    m.set(k, [...(m.get(k) ?? []), [i, j]]);
  }
  return [...m.values()];
};
const fill = (g, start, ok, visit) => {
  const q = [start];
  if (!ok(...start)) return;
  visit(...start);
  for (let h = 0; h < q.length; h++)
    for (const [a, b] of around(...q[h]))
      if (inside(g, a, b) && ok(a, b)) {
        visit(a, b);
        q.push([a, b]);
      }
};

export default [
  problem({
    title: 'Largest garden bed',
    level: 'Medium',
    pattern: graphs,
    say: 'In a garden plan `1` is soil and `0` is path. Soil cells that share an edge form one bed. Return the size of the largest bed, or 0.',
    limits: ['1 ≤ rows, columns ≤ 300', 'Cells are 0 or 1'],
    sig: 'largestBed(plan: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 1, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        ],
      ],
      [[[[0]]]],
    ],
    edges: [
      [[[1]]],
      [
        [
          [1, 0],
          [0, 1],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 1)];
    },
    scale: (n) => [seq(n, () => new Array(n).fill(1))],
    maxN: 300,
    growth: 2,
    solve: (g) => {
      let best = 0;
      g.forEach((row, i) => {
        row.forEach((_, j) => {
          let c = 0;
          fill(
            g,
            [i, j],
            (a, b) => g[a][b] === 1,
            (a, b) => {
              g[a][b] = 0;
              c++;
            },
          );
          best = Math.max(best, c);
        });
      });
      return best;
    },
    brute: (g) =>
      Math.max(
        0,
        ...regions(g, (a, b) => a && b)
          .filter(([[i, j]]) => g[i][j])
          .map((x) => x.length),
      ),
    hints: [
      'Pick a soil cell. How would you measure its bed?',
      'Spread to its neighbours, and theirs. How do you avoid counting a cell twice?',
      'Mark cells as visited as you reach them. Start a new spread from every unvisited soil cell and keep the largest count.',
    ],
    approach:
      'Flood fill from each unvisited soil cell and count what you reach. Mark a cell when you add it, not when you process it, or it can be added several times.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Paint bucket',
    level: 'Easy',
    pattern: graphs,
    say: 'Click a pixel at `(row, column)` with the paint bucket. That pixel, and every pixel of the same colour joined to it by edges, takes the new colour. Return the picture.',
    limits: ['1 ≤ rows, columns ≤ 300', '0 ≤ colour ≤ 1,000'],
    sig: 'paintBucket(picture: int[][], row: int, column: int, colour: int) -> int[][]',
    samples: [
      [
        [
          [
            [1, 1, 1],
            [1, 1, 0],
            [1, 0, 1],
          ],
          1,
          1,
          2,
        ],
      ],
    ],
    edges: [
      [[[0]], 0, 0, 0],
      [[[1, 1]], 0, 1, 1],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 1), r.int(0, h - 1), r.int(0, w - 1), r.int(0, 2)];
    },
    scale: (n) => [seq(n, () => new Array(n).fill(1)), 0, 0, 2],
    maxN: 300,
    growth: 2,
    solve: (g, i, j, c) => {
      const old = g[i][j];
      if (old !== c)
        fill(
          g,
          [i, j],
          (a, b) => g[a][b] === old,
          (a, b) => {
            g[a][b] = c;
          },
        );
      return g;
    },
    brute: (g, i, j, c) => {
      const mine = regions(g, (a, b) => a === b).find((x) =>
        x.some(([a, b]) => a === i && b === j),
      );
      for (const [a, b] of mine) g[a][b] = c;
      return g;
    },
    hints: [
      'Remember the starting colour before you change it. Why?',
      'You need it to decide which neighbours to paint.',
      'Spread to neighbours of the old colour. If the new colour is the same as the old one, return straight away.',
    ],
    approach:
      'Painting also marks a pixel as done, since it no longer has the old colour. That trick fails when both colours are equal, which would loop forever, so check it first.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'How the rumour spreads',
    level: 'Medium',
    pattern: graphs,
    say: 'Desks are in a grid: `0` is empty, `1` is someone who has not heard the rumour and `2` is someone who has. Every minute, the rumour spreads to people at desks sharing an edge. Return the minutes until everyone knows, or −1 if someone never will.',
    limits: ['1 ≤ rows, columns ≤ 300'],
    sig: 'rumourMinutes(desks: int[][]) -> int',
    samples: [
      [
        [
          [
            [2, 1, 1],
            [1, 1, 0],
            [0, 1, 1],
          ],
        ],
      ],
      [[[[2, 0, 1]]]],
      [[[[0, 2]]], 'Nobody is left to tell.'],
    ],
    edges: [[[[1]]], [[[0]]], [[[2, 1, 2]]]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 4).map((x) => x.map((v) => (v > 2 ? 1 : v)))];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j ? 1 : 2)))],
    maxN: 300,
    growth: 2,
    solve: (g) => {
      let q = [];
      let left = 0;
      g.forEach((row, i) => {
        row.forEach((x, j) => {
          if (x === 2) q.push([i, j]);
          left += x === 1 ? 1 : 0;
        });
      });
      let t = 0;
      while (left && q.length) {
        t++;
        const next = [];
        for (const [i, j] of q)
          for (const [a, b] of around(i, j))
            if (inside(g, a, b) && g[a][b] === 1) {
              g[a][b] = 2;
              left--;
              next.push([a, b]);
            }
        q = next;
      }
      return left ? -1 : t;
    },
    brute: (g) => {
      for (let t = 0; ; t++) {
        if (!g.flat().includes(1)) return t;
        const n = g.map((row, i) =>
          row.map((x, j) =>
            x === 1 && around(i, j).some(([a, b]) => inside(g, a, b) && g[a][b] === 2) ? 2 : x,
          ),
        );
        if (JSON.stringify(n) === JSON.stringify(g)) return -1;
        g = n;
      }
    },
    hints: [
      'Several people know at the start. Do you need one search for each?',
      'They all spread at the same time, so start one search from all of them.',
      'Go minute by minute with a queue holding every knower at first. Count people who have not heard, to know when to stop.',
    ],
    approach:
      'Breadth-first search with many starting points: each round is a minute. Counting the remaining people tells you both when to stop and whether someone is cut off.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Steps to the nearest exit',
    level: 'Medium',
    pattern: graphs,
    say: 'In a floor plan `1` is an exit and `0` is a room. Return a grid with the number of steps from each cell to the nearest exit, moving between cells that share an edge. There is at least one exit.',
    limits: ['1 ≤ rows, columns ≤ 300'],
    sig: 'stepsToExit(plan: int[][]) -> int[][]',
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
    edges: [[[[1]]], [[[0, 1]]]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      const g = grid(r, h, w, 0, 3).map((x) => x.map((v) => (v === 3 ? 1 : 0)));
      g[r.int(0, h - 1)][r.int(0, w - 1)] = 1;
      return [g];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j ? 0 : 1)))],
    maxN: 300,
    growth: 2,
    solve: (g) => {
      const d = g.map((r) => r.map((x) => (x ? 0 : -1)));
      const q = [];
      g.forEach((r, i) => {
        r.forEach((x, j) => {
          if (x) q.push([i, j]);
        });
      });
      for (let h = 0; h < q.length; h++) {
        const [i, j] = q[h];
        for (const [a, b] of around(i, j))
          if (inside(g, a, b) && d[a][b] < 0) {
            d[a][b] = d[i][j] + 1;
            q.push([a, b]);
          }
      }
      return d;
    },
    brute: (g) => {
      const e = g.flatMap((r, i) => r.flatMap((x, j) => (x ? [[i, j]] : [])));
      return g.map((r, i) =>
        r.map((_, j) => Math.min(...e.map(([a, b]) => Math.abs(a - i) + Math.abs(b - j)))),
      );
    },
    hints: [
      'A search from every room is slow. Could you turn the search around?',
      'Start at the exits and walk outward.',
      'Put all exits in a queue with distance 0. Each unvisited neighbour gets one more than the cell that reached it.',
    ],
    approach:
      'Search from all exits at once. The first time a room is reached is along a shortest route, so each cell is settled once.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Ponds and puddles',
    level: 'Medium',
    pattern: graphs,
    say: 'In a map `O` is water and `X` is land. Water joined by edges to the border of the map can drain away. Fill in all water that **cannot** drain by turning it into `X`. Return the map as rows of text.',
    limits: ['1 ≤ rows, columns ≤ 300, all rows have the same length'],
    sig: 'fillPuddles(map: string[]) -> string[]',
    samples: [[[['XXXX', 'XOOX', 'XXOX', 'XOXX']], 'The bottom water touches the border.']],
    edges: [[['O']], [['OOO', 'OXO', 'OOO']], [['XXX', 'XOX', 'XXX']]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [seq(h, () => r.text(w, 'XXO'))];
    },
    scale: (n) => [
      seq(n, (i) => (i && i < n - 1 ? `X${'O'.repeat(Math.max(0, n - 2))}X` : 'X'.repeat(n))),
    ],
    maxN: 300,
    growth: 2,
    solve: (m) => {
      const g = m.map((s) => [...s]);
      const keep = g.map((r) => r.map(() => false));
      g.forEach((r, i) => {
        r.forEach((_, j) => {
          if (!i || !j || i === g.length - 1 || j === r.length - 1)
            fill(
              g,
              [i, j],
              (a, b) => g[a][b] === 'O' && !keep[a][b],
              (a, b) => {
                keep[a][b] = true;
              },
            );
        });
      });
      return keep.map((r) => r.map((k) => (k ? 'O' : 'X')).join(''));
    },
    brute: (m) => {
      const g = m.map((s) => [...s]);
      for (const c of regions(g, (a, b) => a === 'O' && b === 'O'))
        if (!c.some(([i, j]) => !i || !j || i === g.length - 1 || j === g[0].length - 1))
          for (const [i, j] of c) g[i][j] = 'X';
      return g.map((r) => r.join(''));
    },
    hints: [
      'Deciding whether water is trapped is awkward from the inside. What is easier to find?',
      'Water that is safe, because it reaches the border.',
      'Spread from every border `O` and mark what you reach. Everything else becomes `X`.',
    ],
    approach:
      'Solve the opposite problem. Flood from the border to mark the water that drains, then turn all unmarked water into land.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Rain to both coasts',
    level: 'Medium',
    pattern: graphs,
    say: 'Rain on a cell flows to neighbours of equal or lower height. The west coast touches the top and left edges, and the east coast the bottom and right. Return all cells `[row, column]` whose rain can reach **both** coasts, sorted by row and then column.',
    limits: ['1 ≤ rows, columns ≤ 200', '0 ≤ height ≤ 100,000'],
    sig: 'bothCoasts(heights: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [1, 2, 3],
            [8, 9, 4],
            [7, 6, 5],
          ],
        ],
      ],
    ],
    edges: [
      [[[1]]],
      [
        [
          [1, 2],
          [3, 1],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 4)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => i + j))],
    maxN: 200,
    growth: 2,
    solve: (g) => {
      const [h, w] = [g.length, g[0].length];
      const reach = (edge) => {
        const s = g.map((r) => r.map(() => false));
        const q = [];
        g.forEach((r, i) => {
          r.forEach((_, j) => {
            if (edge(i, j)) {
              s[i][j] = true;
              q.push([i, j]);
            }
          });
        });
        for (let k = 0; k < q.length; k++) {
          const [i, j] = q[k];
          for (const [a, b] of around(i, j))
            if (inside(g, a, b) && !s[a][b] && g[a][b] >= g[i][j]) {
              s[a][b] = true;
              q.push([a, b]);
            }
        }
        return s;
      };
      const x = reach((i, j) => !i || !j);
      const y = reach((i, j) => i === h - 1 || j === w - 1);
      return g.flatMap((r, i) => r.flatMap((_, j) => (x[i][j] && y[i][j] ? [[i, j]] : [])));
    },
    brute: (g) => {
      const [h, w] = [g.length, g[0].length];
      return g.flatMap((r, i) =>
        r.flatMap((_, j) => {
          const seen = new Set([`${i},${j}`]);
          const q = [[i, j]];
          for (const [a, b] of q)
            for (const [c, d] of around(a, b))
              if (inside(g, c, d) && g[c][d] <= g[a][b] && !seen.has(`${c},${d}`)) {
                seen.add(`${c},${d}`);
                q.push([c, d]);
              }
          return q.some(([a, b]) => !a || !b) && q.some(([a, b]) => a === h - 1 || b === w - 1)
            ? [[i, j]]
            : [];
        }),
      );
    },
    hints: [
      'Following rain down from every cell repeats a lot. What if water ran uphill?',
      'Start at a coast and climb to neighbours of equal or greater height.',
      'Do that once for each coast. The answer is the cells reached both times.',
    ],
    approach:
      'Reverse the flow. Two searches, one from each coast, mark every cell that drains there. Take the overlap.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Order of the recipe',
    level: 'Medium',
    pattern: graphs,
    say: 'A recipe has steps `0` to `n − 1`. A rule `[a, b]` means step `a` must come before step `b`. Return the order of all steps that is **smallest in dictionary order**, or an empty list if the rules contradict each other.',
    limits: ['1 ≤ n ≤ 20,000', '0 ≤ rules.length ≤ 50,000'],
    sig: 'recipeOrder(n: int, rules: int[][]) -> int[]',
    samples: [
      [
        [
          4,
          [
            [3, 0],
            [1, 2],
          ],
        ],
        '1, 2, 3, 0.',
      ],
      [
        [
          2,
          [
            [0, 1],
            [1, 0],
          ],
        ],
      ],
    ],
    edges: [
      [1, []],
      [2, [[1, 0]]],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), r.int(1, 6));
      const o = r.shuffle(seq(k, (i) => i));
      const e = links(r, k, r.int(0, k)).map(([a, b]) => [o[a], o[b]]);
      if (r.int(0, 3) === 0 && e.length) e.push([e[0][1], e[0][0]]);
      return [k, e];
    },
    scale: (n) => [n, seq(n - 1, (i) => [n - 1 - i, n - 2 - i])],
    maxN: 20_000,
    solve: (n, e) => {
      const g = nextTo(n, e, true);
      const need = new Array(n).fill(0);
      for (const [, b] of e) need[b]++;
      const h = new Heap((a, b) => a < b);
      need.forEach((x, i) => {
        if (!x) h.push(i);
      });
      const out = [];
      while (h.size) {
        const x = h.pop();
        out.push(x);
        for (const [y] of g[x]) if (--need[y] === 0) h.push(y);
      }
      return out.length === n ? out : [];
    },
    brute: (n, e) =>
      perms(seq(n, (i) => i))
        .filter((p) => e.every(([a, b]) => p.indexOf(a) < p.indexOf(b)))
        .sort(byList)[0] ?? [],
    hints: [
      'Which steps can come first?',
      'Those that wait for nothing. After doing one, what changes?',
      'Count what each step waits for. Take the smallest free step from a min-heap and lower the counts of those after it. If some are never free, there is a loop.',
    ],
    approach:
      'Topological sort by removing free steps, with a heap to choose the smallest. If fewer than `n` steps come out, the rest are stuck in a loop.',
    cost: ['O((n + rules) log n)', 'O(n + rules)'],
  }),
  problem({
    title: 'Fewest semesters',
    level: 'Medium',
    pattern: graphs,
    say: 'Courses are numbered `0` to `n − 1`, and `[a, b]` means `a` must be finished before `b` starts. You can take any number of courses in a semester. Return the fewest semesters needed for all of them, or −1 if it is impossible.',
    limits: ['1 ≤ n ≤ 20,000', '0 ≤ rules.length ≤ 50,000'],
    sig: 'fewestSemesters(n: int, rules: int[][]) -> int',
    samples: [
      [
        [
          3,
          [
            [0, 2],
            [1, 2],
          ],
        ],
      ],
      [
        [
          2,
          [
            [0, 1],
            [1, 0],
          ],
        ],
      ],
    ],
    edges: [
      [1, []],
      [
        3,
        [
          [0, 1],
          [1, 2],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), 30);
      const e = links(r, k, r.int(0, 2 * k));
      if (r.int(0, 3) === 0 && e.length) e.push([e[0][1], e[0][0]]);
      return [k, e];
    },
    scale: (n) => [n, seq(n - 1, (i) => [i, i + 1])],
    maxN: 20_000,
    solve: (n, e) => {
      const g = nextTo(n, e, true);
      const need = new Array(n).fill(0);
      for (const [, b] of e) need[b]++;
      let q = seq(n, (i) => i).filter((i) => !need[i]);
      let t = 0;
      let done = 0;
      while (q.length) {
        t++;
        done += q.length;
        const next = [];
        for (const x of q) for (const [y] of g[x]) if (--need[y] === 0) next.push(y);
        q = next;
      }
      return done === n ? t : -1;
    },
    brute: (n, e) => {
      const s = new Array(n).fill(1);
      for (let r = 0; r <= n; r++) {
        let moved = false;
        for (const [a, b] of e)
          if (s[b] <= s[a]) {
            s[b] = s[a] + 1;
            moved = true;
          }
        if (!moved) return Math.max(...s);
      }
      return -1;
    },
    hints: [
      'What can you take in the first semester?',
      'Everything that needs nothing. And in the second?',
      'Remove finished courses in rounds. Each round is a semester. If courses remain with none free, there is a loop.',
    ],
    approach:
      'Peel off all free courses at once and count the rounds. The answer equals the length of the longest chain of requirements.',
    cost: ['O(n + rules)', 'O(n + rules)'],
  }),
  problem({
    title: 'Groups of friends',
    level: 'Medium',
    pattern: graphs,
    say: 'There are `n` people, and each link `[a, b]` is a friendship. Friends of friends belong to the same group. Return the number of groups. Someone alone is a group too.',
    limits: ['1 ≤ n ≤ 50,000', '0 ≤ links.length ≤ 100,000'],
    sig: 'friendGroups(n: int, links: int[][]) -> int',
    samples: [
      [
        [
          5,
          [
            [0, 1],
            [1, 2],
            [3, 4],
          ],
        ],
      ],
      [[3, []]],
    ],
    edges: [
      [1, []],
      [2, [[0, 1]]],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), 40);
      return [k, links(r, k, r.int(0, k))];
    },
    scale: (n) => [n, seq(n - 1, (i) => [i, i + 1])],
    maxN: 50_000,
    solve: (n, e) => {
      const f = finder(n);
      let c = n;
      for (const [a, b] of e) if (f.join(a, b)) c--;
      return c;
    },
    brute: (n, e) => {
      const l = seq(n, (i) => i);
      for (let k = 0; k < n; k++) for (const [a, b] of e) l[a] = l[b] = Math.min(l[a], l[b]);
      return new Set(l).size;
    },
    hints: [
      'Begin with n groups. What does each friendship do?',
      'It joins two groups, unless they are already the same one.',
      'Use union-find: follow each person to the head of their group. If the heads differ, join them and take one off the count.',
    ],
    approach:
      'Union-find starts with everyone alone and loses one group for each link that joins two. Shortening paths while searching keeps it almost linear. Searching from each unvisited person works as well.',
    cost: ['O(n + links)', 'O(n)'],
  }),
  problem({
    title: 'One cable too many',
    level: 'Medium',
    pattern: graphs,
    say: 'Computers `0` to `n − 1` were joined into one network with `n − 1` cables and no loops. Then someone added one more. Return the **last** cable in the list that can be removed to leave a network without loops.',
    limits: ['3 ≤ cables.length = n ≤ 50,000', 'No repeated cables'],
    sig: 'extraCable(cables: int[][]) -> int[]',
    samples: [
      [
        [
          [
            [0, 1],
            [0, 2],
            [1, 2],
          ],
        ],
      ],
      [
        [
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [0, 3],
            [0, 4],
          ],
        ],
        'The loop is 0, 1, 2, 3.',
      ],
    ],
    edges: [
      [
        [
          [1, 2],
          [0, 1],
          [0, 2],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.max(3, n);
      const e = seq(k - 1, (i) => [r.int(0, i), i + 1]);
      for (;;) {
        const a = r.int(0, k - 2);
        const b = r.int(a + 1, k - 1);
        if (!e.some(([x, y]) => x === a && y === b)) {
          e.push([a, b]);
          return [r.shuffle(e)];
        }
      }
    },
    scale: (n) => [[...seq(n - 1, (i) => [i, i + 1]), [0, n - 1]]],
    maxN: 50_000,
    solve: (e) => {
      const f = finder(e.length);
      return e.find(([a, b]) => !f.join(a, b));
    },
    brute: (e) =>
      e
        .filter((_, i) => {
          const f = finder(e.length);
          return e.filter((_, j) => j !== i).every(([a, b]) => f.join(a, b));
        })
        .at(-1),
    hints: [
      'Add the cables one at a time. When does a loop appear?',
      'When a cable joins two computers that are already connected.',
      'Use union-find. The first cable whose ends share a group closes the loop, and it is the last one of the loop in the list.',
    ],
    approach:
      'With exactly one loop, the cable that closes it is its last in the list. Union-find spots it because both ends already have the same head.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'One letter at a time',
    level: 'Hard',
    pattern: graphs,
    say: 'Change `start` into `goal` one letter at a time. Every word along the way, including `goal`, must be in `words`. Return the number of words in the shortest chain, counting both ends, or 0 if there is none.',
    limits: [
      '1 ≤ words.length ≤ 2,000',
      '1 ≤ word length ≤ 8, all equal',
      'Lowercase English letters only',
      'start and goal are different',
    ],
    sig: 'wordChain(start: string, goal: string, words: string[]) -> int',
    samples: [
      [['hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog']], 'hit, hot, dot, dog, cog.'],
      [['hit', 'cog', ['hot']]],
    ],
    edges: [
      ['a', 'b', ['b']],
      ['ab', 'ba', ['bb', 'ba']],
    ],
    random: (r, n) => {
      const w = [...new Set(seq(one(n), () => r.text(3, 'abc')))];
      return ['aaa', w[0] === 'aaa' ? 'bbb' : w[0], r.shuffle(w)];
    },
    scale: (n) => [
      'aaaa',
      `${letters[3]}${letters[4]}${letters[5]}${letters[1]}`,
      seq(
        n,
        (i) =>
          letters[i % 8] + letters[(i >> 3) % 8] + letters[(i >> 6) % 8] + letters[(i >> 9) % 8],
      ),
    ],
    maxN: 2000,
    solve: (s, g, w) => {
      const left = new Set(w);
      let q = [s];
      for (let d = 1; q.length; d++) {
        const next = [];
        for (const x of q) {
          if (x === g) return d;
          for (let i = 0; i < x.length; i++)
            for (const c of letters) {
              const y = x.slice(0, i) + c + x.slice(i + 1);
              if (left.delete(y)) next.push(y);
            }
        }
        q = next;
      }
      return 0;
    },
    brute: (s, g, w) => {
      const all = [s, ...w.filter((x) => x !== s)];
      const near = (a, b) => [...a].filter((c, i) => c !== b[i]).length === 1;
      const e = all.flatMap((a, i) => all.flatMap((b, j) => (i < j && near(a, b) ? [[i, j]] : [])));
      const j = all.indexOf(g);
      const d = j < 0 ? Infinity : floyd(all.length, e)[0][j];
      return d === Infinity ? 0 : d + 1;
    },
    hints: [
      'Think of words as points. When are two of them linked?',
      'When one letter differs. Then this is a shortest path, and every step costs the same.',
      'Breadth-first search. To find neighbours, try all 26 letters at each position and look the result up in a set. Remove words once you use them.',
    ],
    approach:
      'Shortest path with equal steps means breadth-first search. Generating `26 × length` neighbours is far cheaper than comparing with every word. Searching from both ends makes it faster still.',
    cost: ['O(words · length² · 26)', 'O(words · length)'],
  }),
  problem({
    title: 'Alarm across the network',
    level: 'Medium',
    pattern: graphs,
    say: 'Computers are numbered `0` to `n − 1`. A cable `[from, to, time]` carries a signal one way in `time` seconds. An alarm goes off at `start`. Return how long until every computer has heard it, or −1 if some never do.',
    limits: ['1 ≤ n ≤ 10,000', '0 ≤ cables.length ≤ 50,000', '1 ≤ time ≤ 1,000'],
    sig: 'alarmTime(n: int, cables: int[][], start: int) -> int',
    samples: [
      [
        [
          4,
          [
            [1, 0, 1],
            [1, 2, 1],
            [2, 3, 1],
          ],
          1,
        ],
      ],
      [[2, [[0, 1, 1]], 1]],
    ],
    edges: [
      [1, [], 0],
      [
        2,
        [
          [0, 1, 5],
          [0, 1, 2],
        ],
        0,
      ],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), 30);
      return [
        k,
        k < 2
          ? []
          : seq(r.int(k, 3 * k), () => {
              const a = r.int(0, k - 1);
              return [a, (a + r.int(1, k - 1)) % k, r.int(1, 9)];
            }),
        r.int(0, k - 1),
      ];
    },
    scale: (n) => [
      n,
      seq(4 * n, (i) => [i % n, ((i % n) + 1 + (i % 7)) % n, 1 + (i % 100)]).filter(
        ([a, b]) => a !== b,
      ),
      0,
    ],
    maxN: 10_000,
    solve: (n, e, s) => {
      const g = nextTo(n, e, true);
      const d = new Array(n).fill(Infinity);
      d[s] = 0;
      const h = new Heap((a, b) => a[0] < b[0]);
      h.push([0, s]);
      while (h.size) {
        const [t, x] = h.pop();
        if (t > d[x]) continue;
        for (const [y, w] of g[x])
          if (t + w < d[y]) {
            d[y] = t + w;
            h.push([d[y], y]);
          }
      }
      const m = Math.max(...d);
      return m === Infinity ? -1 : m;
    },
    brute: (n, e, s) => {
      const m = Math.max(...floyd(n, e, true)[s]);
      return m === Infinity ? -1 : m;
    },
    hints: [
      'Cables have different times, so fewest hops is not the same as fastest. Which computer hears it next?',
      'The one with the smallest arrival time so far. Nothing can improve that time any more.',
      'Use a min-heap of (time, computer). Skip outdated entries, and offer better times to the neighbours. The answer is the largest final time.',
    ],
    approach:
      "This is Dijkstra's algorithm. The closest unfinished computer is final, because every other route is already longer. Old heap entries are ignored when they come out.",
    cost: ['O(cables · log n)', 'O(n + cables)'],
  }),
  problem({
    title: 'Cheap trip, few changes',
    level: 'Medium',
    pattern: graphs,
    say: 'A flight `[from, to, price]` goes one way. Return the lowest price from `start` to `goal` using at most `flightsMax` flights, or −1 if that is impossible.',
    limits: [
      '1 ≤ n ≤ 500',
      '0 ≤ flights.length ≤ 5,000',
      '1 ≤ price ≤ 10,000',
      '1 ≤ flightsMax ≤ 100',
    ],
    sig: 'cheapTrip(n: int, flights: int[][], start: int, goal: int, flightsMax: int) -> int',
    samples: [
      [
        [
          3,
          [
            [0, 1, 100],
            [1, 2, 100],
            [0, 2, 500],
          ],
          0,
          2,
          2,
        ],
      ],
      [
        [
          3,
          [
            [0, 1, 100],
            [1, 2, 100],
            [0, 2, 500],
          ],
          0,
          2,
          1,
        ],
      ],
    ],
    edges: [
      [1, [], 0, 0, 1],
      [2, [], 0, 1, 3],
    ],
    random: (r, n) => {
      const k = Math.min(two(n), 8);
      return [
        k,
        seq(r.int(1, 2 * k), () => {
          const a = r.int(0, k - 1);
          return [a, (a + r.int(1, k - 1)) % k, r.int(1, 9)];
        }),
        r.int(0, k - 1),
        r.int(0, k - 1),
        r.int(1, 4),
      ];
    },
    scale: (n) => [
      n,
      seq(10 * n, (i) => [i % n, (i * 7 + 1) % n, 1 + (i % 50)]).filter(([a, b]) => a !== b),
      0,
      n - 1,
      100,
    ],
    maxN: 500,
    solve: (n, e, s, g, k) => {
      let d = new Array(n).fill(Infinity);
      d[s] = 0;
      for (let i = 0; i < k; i++) {
        const x = [...d];
        for (const [a, b, p] of e) if (d[a] + p < x[b]) x[b] = d[a] + p;
        d = x;
      }
      return d[g] === Infinity ? -1 : d[g];
    },
    brute: (_n, e, s, g, k) => {
      const go = (x, left) =>
        x === g
          ? 0
          : left
            ? Math.min(
                Infinity,
                ...e.filter(([a]) => a === x).map(([, b, p]) => p + go(b, left - 1)),
              )
            : Infinity;
      const v = go(s, k);
      return v === Infinity ? -1 : v;
    },
    hints: [
      'The cheapest way to a city may use too many flights. What must you keep track of besides price?',
      'The number of flights. Think in rounds: the best prices with at most 1 flight, then 2, and so on.',
      'In each round, improve every city through every flight, using only the prices from the **previous** round.',
    ],
    approach:
      'Bellman–Ford with a limited number of rounds. Copying the prices before each round matters. Without it, one round could chain several flights.',
    cost: ['O(flightsMax · flights)', 'O(n)'],
  }),
  problem({
    title: 'Wire up the village',
    level: 'Medium',
    pattern: graphs,
    say: 'Houses are points `[x, y]`. A wire between two costs `|x1 − x2| + |y1 − y2|`. Return the lowest total cost of connecting all houses.',
    limits: [
      '1 ≤ houses.length ≤ 1,000',
      '−1,000,000 ≤ x, y ≤ 1,000,000, all different',
      'The answer fits in a 32-bit integer',
    ],
    sig: 'wireVillage(houses: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 0],
            [2, 2],
            [3, 10],
            [5, 2],
            [7, 0],
          ],
        ],
      ],
    ],
    edges: [
      [[[0, 0]]],
      [
        [
          [0, 0],
          [1, 1],
        ],
      ],
    ],
    random: (r, n) => [
      [
        ...new Map(
          seq(Math.min(one(n), r.int(1, 7)), () => r.ints(2, 0, 9)).map((p) => [p.join(), p]),
        ).values(),
      ],
    ],
    scale: (n) => [seq(n, (i) => [i, noise(i, 1000)])],
    maxN: 1000,
    growth: 2,
    solve: (p) => {
      const d = new Array(p.length).fill(Infinity);
      d[0] = 0;
      const done = new Set();
      let c = 0;
      while (done.size < p.length) {
        let x = -1;
        d.forEach((v, i) => {
          if (!done.has(i) && (x < 0 || v < d[x])) x = i;
        });
        done.add(x);
        c += d[x];
        p.forEach((q, i) => {
          if (!done.has(i))
            d[i] = Math.min(d[i], Math.abs(q[0] - p[x][0]) + Math.abs(q[1] - p[x][1]));
        });
      }
      return c;
    },
    brute: (p) => {
      const e = p
        .flatMap((a, i) =>
          p.flatMap((b, j) =>
            i < j ? [[Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), i, j]] : [],
          ),
        )
        .sort((a, b) => a[0] - b[0]);
      const f = finder(p.length);
      return sum(e.filter(([, a, b]) => f.join(a, b)).map((x) => x[0]));
    },
    hints: [
      'How many wires do you need for n houses?',
      'n − 1, without loops. Start with one house. Which wire should you add first?',
      'The cheapest from any connected house to any other. Keep, for each unconnected house, its cheapest link to the group.',
    ],
    approach:
      "Every pair can be wired, so Prim's algorithm with a plain array fits well: add the nearest house and refresh the others' distances. Sorting all pairs with union-find works, but is slower here.",
    cost: ['O(n²)', 'O(n)'],
  }),
  problem({
    title: 'Two rival teams',
    level: 'Medium',
    pattern: graphs,
    say: 'Each rivalry `[a, b]` means those two people refuse to be on the same team. Return whether all `n` people can be split into two teams. A team may be empty.',
    limits: ['1 ≤ n ≤ 20,000', '0 ≤ rivalries.length ≤ 50,000'],
    sig: 'twoTeams(n: int, rivalries: int[][]) -> bool',
    samples: [
      [
        [
          4,
          [
            [0, 1],
            [0, 2],
            [1, 3],
          ],
        ],
      ],
      [
        [
          3,
          [
            [0, 1],
            [1, 2],
            [0, 2],
          ],
        ],
      ],
    ],
    edges: [
      [1, []],
      [
        5,
        [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [0, 4],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), 20);
      return [k, links(r, k, r.int(0, k + 1))];
    },
    scale: (n) => [n, seq(n - 1, (i) => [i, i + 1])],
    maxN: 20_000,
    solve: (n, e) => {
      const g = nextTo(n, e);
      const t = new Array(n).fill(0);
      for (let s = 0; s < n; s++) {
        if (t[s]) continue;
        t[s] = 1;
        const q = [s];
        for (const x of q)
          for (const [y] of g[x]) {
            if (t[y] === t[x]) return false;
            if (!t[y]) {
              t[y] = -t[x];
              q.push(y);
            }
          }
      }
      return true;
    },
    brute: (n, e) => {
      const f = finder(2 * n);
      for (const [a, b] of e) {
        f.join(a, b + n);
        f.join(b, a + n);
      }
      return seq(n, (i) => i).every((i) => f.find(i) !== f.find(i + n));
    },
    hints: [
      'Put one person in team A. Who is forced where?',
      'All their rivals go to B, and the rivals of those go to A.',
      'Spread through the rivalries, giving each person the opposite team. If two rivals end up together, it is impossible. Repeat for people not reached yet.',
    ],
    approach:
      'After the first choice in a connected group, everything is forced, so one contradiction proves it impossible. This happens exactly when there is a loop of odd length.',
    cost: ['O(n + rivalries)', 'O(n + rivalries)'],
  }),
  problem({
    title: 'Locked rooms',
    level: 'Easy',
    pattern: graphs,
    say: 'Room 0 is open and the rest are locked. `keys[i]` lists the rooms whose keys lie in room `i`. Return whether you can visit every room.',
    limits: ['1 ≤ keys.length ≤ 10,000', '0 ≤ total number of keys ≤ 50,000'],
    sig: 'canVisitAll(keys: int[][]) -> bool',
    samples: [
      [[[[1], [2], []]]],
      [[[[1, 2], [0], [], [3]]], 'The key to room 3 is locked inside it.'],
    ],
    edges: [[[[]]], [[[], [0]]]],
    random: (r, n) => {
      const k = one(n);
      return [seq(k, () => r.ints(r.int(0, 3), 0, k - 1))];
    },
    scale: (n) => [seq(n, (i) => (i + 1 < n ? [i + 1] : []))],
    maxN: 10_000,
    solve: (k) => {
      const seen = new Set([0]);
      for (const x of seen) for (const y of k[x]) seen.add(y);
      return seen.size === k.length;
    },
    brute: (k) => {
      const open = k.map((_, i) => i === 0);
      for (let t = 0; t < k.length; t++)
        k.forEach((l, i) => {
          if (open[i]) for (const y of l) open[y] = true;
        });
      return open.every((x) => x);
    },
    hints: [
      'Walk through it. What do you do with a new key?',
      'Add that room to a list of rooms to visit, unless you already have.',
      'Search from room 0 with a stack or queue and count the rooms you reach.',
    ],
    approach:
      'Keys are one-way links between rooms, so ask whether everything is reachable from room 0. Any graph search does it.',
    cost: ['O(rooms + keys)', 'O(rooms)'],
  }),
  problem({
    title: 'Rising tide crossing',
    level: 'Hard',
    pattern: graphs,
    say: 'Rocks in a square bay have different heights. At time `t` you can stand on rocks of height at most `t`, and move between those sharing an edge in no time. Return the earliest time you can get from the top-left rock to the bottom-right.',
    limits: ['1 ≤ bay.length = bay[i].length ≤ 100', '0 ≤ height ≤ 1,000,000'],
    sig: 'earliestCrossing(bay: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 2],
            [1, 3],
          ],
        ],
      ],
      [
        [
          [
            [0, 9, 9],
            [1, 9, 9],
            [2, 3, 4],
          ],
        ],
      ],
    ],
    edges: [
      [[[5]]],
      [
        [
          [3, 0],
          [0, 0],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(12, one(n >> 1));
      return [grid(r, k, k, 0, 9)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => noise(i * n + j, 1_000_000)))],
    maxN: 100,
    growth: 2,
    solve: (g) => {
      const n = g.length;
      const h = new Heap((a, b) => a[0] < b[0]);
      const seen = g.map((r) => r.map(() => false));
      seen[0][0] = true;
      h.push([g[0][0], 0, 0]);
      for (;;) {
        const [t, i, j] = h.pop();
        if (i === n - 1 && j === n - 1) return t;
        for (const [a, b] of around(i, j))
          if (inside(g, a, b) && !seen[a][b]) {
            seen[a][b] = true;
            h.push([Math.max(t, g[a][b]), a, b]);
          }
      }
    },
    brute: (g) => {
      const n = g.length;
      for (const t of [...new Set(g.flat())].sort(up)) {
        const seen = g.map((r) => r.map(() => false));
        fill(
          g,
          [0, 0],
          (a, b) => !seen[a][b] && g[a][b] <= t,
          (a, b) => {
            seen[a][b] = true;
          },
        );
        if (seen[n - 1][n - 1]) return t;
      }
    },
    hints: [
      'What does a route cost here? It is not a sum.',
      'It is the tallest rock on it, and you want that as low as possible.',
      'Always step to the lowest reachable rock, using a min-heap, and remember the tallest height so far.',
    ],
    approach:
      "Dijkstra's idea with max in place of plus. The first time you take the goal from the heap, its value is the smallest possible maximum. Binary searching the time with a flood fill also works.",
    cost: ['O(n² log n)', 'O(n²)'],
  }),
  problem({
    title: 'Longest climb',
    level: 'Hard',
    pattern: graphs,
    say: 'From a cell you may step to a neighbour sharing an edge if it is **strictly higher**. Return the number of cells in the longest climb, starting anywhere.',
    limits: ['1 ≤ rows, columns ≤ 200', '0 ≤ height ≤ 1,000,000'],
    sig: 'longestClimb(heights: int[][]) -> int',
    samples: [
      [
        [
          [
            [9, 9, 4],
            [6, 6, 8],
            [2, 1, 1],
          ],
        ],
        '1, 2, 6, 9.',
      ],
    ],
    edges: [
      [[[1]]],
      [[[1, 1]]],
      [
        [
          [1, 2],
          [4, 3],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 9)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => i + j))],
    maxN: 200,
    growth: 2,
    solve: (g) => {
      const m = g.map((r) => r.map(() => 0));
      const go = (i, j) => {
        if (!m[i][j]) {
          let b = 0;
          for (const [x, y] of around(i, j))
            if (inside(g, x, y) && g[x][y] > g[i][j]) b = Math.max(b, go(x, y));
          m[i][j] = b + 1;
        }
        return m[i][j];
      };
      return Math.max(...g.flatMap((r, i) => r.map((_, j) => go(i, j))));
    },
    brute: (g) => {
      const c = g.flatMap((r, i) => r.map((h, j) => [h, i, j])).sort((a, b) => b[0] - a[0]);
      const m = {};
      for (const [h, i, j] of c)
        m[[i, j]] =
          1 +
          Math.max(
            0,
            ...around(i, j)
              .filter(([a, b]) => inside(g, a, b) && g[a][b] > h)
              .map((k) => m[k]),
          );
      return Math.max(...Object.values(m));
    },
    hints: [
      'Suppose you know the longest climb from each higher neighbour. What is it from here?',
      'One more than the best of them. Can you ever return to a cell?',
      'No, because heights only rise, so there are no loops. Save the answer for each cell and reuse it.',
    ],
    approach:
      'Strictly rising steps can never form a loop, so the climb from a cell is a fixed number. Depth-first search with saved answers computes each once, and no visited marks are needed.',
    cost: ['O(rows · columns)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Bridge between two islands',
    level: 'Medium',
    pattern: graphs,
    say: 'A map has **exactly two** islands of `1`s, joined by edges, in a sea of `0`s. Return the fewest `0` cells you must fill to connect them.',
    limits: ['2 ≤ map.length = map[i].length ≤ 100'],
    sig: 'shortestBridge(map: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 1],
            [1, 0],
          ],
        ],
      ],
      [
        [
          [
            [1, 0, 0],
            [0, 0, 0],
            [0, 0, 1],
          ],
        ],
      ],
    ],
    edges: [
      [
        [
          [1, 0, 1],
          [1, 0, 1],
          [1, 0, 1],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(14, Math.max(3, n >> 1));
      const g = seq(k, () => new Array(k).fill(0));
      const cut = r.int(1, k - 2);
      for (const [lo, hi] of [
        [0, cut - 1],
        [cut + 1, k - 1],
      ]) {
        let i = r.int(lo, hi);
        let j = r.int(0, k - 1);
        for (let s = 0; s < k; s++) {
          g[i][j] = 1;
          if (r.int(0, 1)) i = Math.min(hi, Math.max(lo, i + r.int(-1, 1)));
          else j = Math.min(k - 1, Math.max(0, j + r.int(-1, 1)));
        }
      }
      return [g];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j === 0 || i + j === 2 * n - 2 ? 1 : 0)))],
    maxN: 100,
    growth: 2,
    solve: (g) => {
      let q = [];
      const i0 = g.findIndex((r) => r.includes(1));
      fill(
        g,
        [i0, g[i0].indexOf(1)],
        (a, b) => g[a][b] === 1,
        (a, b) => {
          g[a][b] = 2;
          q.push([a, b]);
        },
      );
      for (let d = 0; ; d++) {
        const next = [];
        for (const [i, j] of q)
          for (const [a, b] of around(i, j)) {
            if (!inside(g, a, b) || g[a][b] === 2) continue;
            if (g[a][b] === 1) return d;
            g[a][b] = 2;
            next.push([a, b]);
          }
        q = next;
      }
    },
    brute: (g) => {
      const [x, y] = regions(g, (a, b) => a && b).filter(([[i, j]]) => g[i][j]);
      return Math.min(
        ...x.flatMap(([i, j]) => y.map(([a, b]) => Math.abs(i - a) + Math.abs(j - b) - 1)),
      );
    },
    hints: [
      'Split it in two: find one island, then reach the other.',
      'What kind of search finds the nearest cell from a whole group?',
      'Flood one island, put all of its cells in a queue, and expand ring by ring until you touch the other.',
    ],
    approach:
      'Flood fill marks the first island and gives the starting cells. A breadth-first search from all of them grows outward one cell at a time, and the first contact is the shortest bridge.',
    cost: ['O(n²)', 'O(n²)'],
  }),
  problem({
    title: 'Roads you cannot lose',
    level: 'Hard',
    pattern: graphs,
    say: 'Towns `0` to `n − 1` are all connected by two-way roads. A road is critical if closing it cuts some towns off from others. Return every critical road as `[smaller, larger]`, sorted by first town and then second.',
    limits: [
      '2 ≤ n ≤ 5,000',
      'n − 1 ≤ roads.length ≤ 20,000',
      'No repeated roads, and the smaller town is listed first',
    ],
    sig: 'criticalRoads(n: int, roads: int[][]) -> int[][]',
    samples: [
      [
        [
          4,
          [
            [0, 1],
            [1, 2],
            [0, 2],
            [1, 3],
          ],
        ],
      ],
    ],
    edges: [
      [2, [[0, 1]]],
      [
        3,
        [
          [0, 1],
          [1, 2],
          [0, 2],
        ],
      ],
    ],
    random: (r, n) => {
      const k = two(n);
      const m = new Map(seq(k - 1, (i) => [r.int(0, i), i + 1]).map((e) => [e.join(), e]));
      for (const e of links(r, k, r.int(0, k >> 1))) m.set(e.join(), e);
      return [k, r.shuffle([...m.values()])];
    },
    scale: (n) => [n, seq(n - 1, (i) => [i >> 1, i + 1])],
    maxN: 5000,
    solve: (n, e) => {
      const g = nextTo(n, e);
      const at = new Array(n).fill(0);
      const low = new Array(n).fill(0);
      let t = 0;
      const out = [];
      const go = (x, from) => {
        at[x] = low[x] = ++t;
        for (const [y] of g[x]) {
          if (y === from) continue;
          if (at[y]) low[x] = Math.min(low[x], at[y]);
          else {
            go(y, x);
            low[x] = Math.min(low[x], low[y]);
            if (low[y] > at[x]) out.push([Math.min(x, y), Math.max(x, y)]);
          }
        }
      };
      go(0, -1);
      return out.sort(byList);
    },
    brute: (n, e) =>
      e
        .filter((_, i) => {
          const f = finder(n);
          let c = n;
          e.forEach(([a, b], j) => {
            if (i !== j && f.join(a, b)) c--;
          });
          return c > 1;
        })
        .sort(byList),
    hints: [
      'When is a road safe to close?',
      'When it is part of a loop, because there is another way round. How would you notice loops in one walk?',
      'Number towns as you first reach them. For each, find the earliest town its part can get back to without the road you came by. If it cannot get past the child, that road is critical.',
    ],
    approach:
      "Tarjan's bridge algorithm. `low[x]` is the earliest-numbered town reachable from below `x` using one extra road. If `low[child] > number[x]`, nothing below gets around the road, so it is critical.",
    cost: ['O(n + roads)', 'O(n + roads)'],
  }),
  problem({
    title: 'Pass it down the chain',
    level: 'Medium',
    pattern: graphs,
    say: 'The head of a company tells their direct reports some news, who then tell theirs. `manager[i]` is the boss of person `i`, or −1 for the head. Person `i` needs `minutes[i]` to tell all of their reports at once. Return how long until everyone knows.',
    limits: [
      '1 ≤ manager.length = minutes.length ≤ 50,000',
      '0 ≤ minutes[i] ≤ 1,000, and 0 for people without reports',
      'Everyone reports to the head, directly or not',
    ],
    sig: 'newsTime(manager: int[], minutes: int[]) -> int',
    samples: [
      [
        [
          [2, 2, -1, 2],
          [0, 0, 1, 0],
        ],
      ],
      [
        [
          [-1, 0, 1],
          [5, 3, 0],
        ],
      ],
    ],
    edges: [[[-1], [0]]],
    random: (r, n) => {
      const k = one(n);
      const m = seq(k, (i) => (i ? r.int(0, i - 1) : -1));
      return [m, m.map((_, i) => (m.includes(i) ? r.int(0, 9) : 0))];
    },
    scale: (n) => [seq(n, (i) => i - 1), seq(n, (i) => (i < n - 1 ? 3 : 0))],
    maxN: 50_000,
    solve: (m, t) => {
      const kids = m.map(() => []);
      let head = 0;
      m.forEach((b, i) => {
        if (b < 0) head = i;
        else kids[b].push(i);
      });
      let best = 0;
      const s = [[head, 0]];
      while (s.length) {
        const [x, d] = s.pop();
        best = Math.max(best, d);
        for (const y of kids[x]) s.push([y, d + t[x]]);
      }
      return best;
    },
    brute: (m, t) =>
      Math.max(
        ...m.map((_, i) => {
          let s = 0;
          for (let x = m[i]; x >= 0; x = m[x]) s += t[x];
          return s;
        }),
      ),
    hints: [
      'When does a given person hear the news?',
      'When their boss heard it, plus the minutes the boss needs.',
      'Walk from the head down, carrying the time. The answer is the latest arrival.',
    ],
    approach:
      'It is the longest path from the root of a tree. Build lists of reports, then walk down adding times. On long chains use a stack of your own, since recursion can go too deep.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Safe metro stations',
    level: 'Medium',
    pattern: graphs,
    say: 'One-way lines run from station `i` to each station in `lines[i]`. A station is safe if **every** ride starting there ends at a station with no lines out, whatever you choose. Return the safe stations in increasing order.',
    limits: ['1 ≤ lines.length ≤ 5,000', '0 ≤ total number of lines ≤ 20,000'],
    sig: 'safeStations(lines: int[][]) -> int[]',
    samples: [[[[[1, 2], [2, 3], [5], [0], [5], [], []]]]],
    edges: [[[[]]], [[[0]]], [[[1], [0]]]],
    random: (r, n) => {
      const k = one(n);
      return [seq(k, () => [...new Set(r.ints(r.int(0, 2), 0, k - 1))])];
    },
    scale: (n) => [seq(n, (i) => [2 * i + 1, 2 * i + 2].filter((x) => x < n))],
    maxN: 5000,
    solve: (g) => {
      const s = new Array(g.length).fill(0);
      const go = (x) => {
        if (s[x]) return s[x] === 2;
        s[x] = 1;
        for (const y of g[x]) if (!go(y)) return false;
        s[x] = 2;
        return true;
      };
      return g.flatMap((_, i) => (go(i) ? [i] : []));
    },
    brute: (g) => {
      const ok = new Set();
      for (let k = 0; k <= g.length; k++)
        g.forEach((l, i) => {
          if (l.every((y) => ok.has(y))) ok.add(i);
        });
      return [...ok].sort(up);
    },
    hints: [
      'When could a ride go on forever?',
      'When it can reach a loop. So a station is unsafe if any line leads to one.',
      'Search with three states: new, on the current path, and safe. Meeting a station on the current path means a loop.',
    ],
    approach:
      'Depth-first search with colours. A station becomes safe only after all its lines lead to safe stations. Those left "on the path" can reach a loop and stay unsafe.',
    cost: ['O(stations + lines)', 'O(stations)'],
  }),
  problem({
    title: 'Turn the photo',
    level: 'Medium',
    pattern: matrix,
    say: 'Rotate a square picture 90 degrees **clockwise** and return it. Try to do it without a second picture.',
    limits: ['1 ≤ photo.length = photo[i].length ≤ 400', '−1,000 ≤ value ≤ 1,000'],
    sig: 'turnPhoto(photo: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
      ],
    ],
    edges: [
      [[[1]]],
      [
        [
          [1, 2],
          [3, 4],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(20, one(n >> 1));
      return [grid(r, k, k, -9, 9)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i * j) % 1000))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      g.reverse();
      for (let i = 0; i < g.length; i++)
        for (let j = 0; j < i; j++) {
          const t = g[i][j];
          g[i][j] = g[j][i];
          g[j][i] = t;
        }
      return g;
    },
    brute: (g) => g.map((r, i) => r.map((_, j) => g[g.length - 1 - j][i])),
    hints: [
      'Where does the first row end up?',
      'As the last column. Can you get there with two simple flips?',
      'Flip the picture top to bottom, then swap across the main diagonal.',
    ],
    approach:
      'A turn is a vertical flip followed by a swap of rows and columns. Both work in place. In the second step only swap below the diagonal, or you undo it.',
    cost: ['O(n²)', 'O(1)'],
  }),
  problem({
    title: 'Snail trail',
    level: 'Medium',
    pattern: matrix,
    say: 'A snail starts at the top-left of a grid and walks clockwise in a spiral toward the centre. Return the values in the order it crosses them.',
    limits: ['1 ≤ rows, columns ≤ 400', '−1,000 ≤ value ≤ 1,000'],
    sig: 'snailTrail(garden: int[][]) -> int[]',
    samples: [
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
      ],
      [
        [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
          ],
        ],
      ],
    ],
    edges: [[[[1]]], [[[1, 2, 3]]], [[[1], [2], [3]]]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, -9, 9)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j) % 1000))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      let [t, b, l, r] = [0, g.length - 1, 0, g[0].length - 1];
      const out = [];
      while (t <= b && l <= r) {
        for (let j = l; j <= r; j++) out.push(g[t][j]);
        t++;
        for (let i = t; i <= b; i++) out.push(g[i][r]);
        r--;
        if (t <= b) for (let j = r; j >= l; j--) out.push(g[b][j]);
        b--;
        if (l <= r) for (let i = b; i >= t; i--) out.push(g[i][l]);
        l++;
      }
      return out;
    },
    brute: (g) => {
      const out = [];
      while (g.length) {
        out.push(...g.shift());
        if (!g.length || !g[0].length) break;
        g = g[0].map((_, j) => g.map((r) => r[r.length - 1 - j]));
      }
      return out;
    },
    hints: [
      'Think in layers. What are the four sides of one layer?',
      'Keep four walls: top, bottom, left, right. What happens to a wall after you walk along it?',
      'It moves inward. Before the bottom and left sides, check that there is still a row or column left.',
    ],
    approach:
      'Walk the four sides and move each wall in afterwards. The two extra checks stop you reading a single remaining row or column twice.',
    cost: ['O(rows · columns)', 'O(1) beyond the output'],
  }),
  problem({
    title: 'Burnt-out bulbs',
    level: 'Medium',
    pattern: matrix,
    say: 'When a bulb in a grid is 0, its whole row and whole column lose power. Set all those to 0 and return the grid. Only the **original** zeros cut power. Try for constant extra memory.',
    limits: ['1 ≤ rows, columns ≤ 400', '−1,000,000 ≤ value ≤ 1,000,000'],
    sig: 'cutPower(bulbs: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [1, 1, 1],
            [1, 0, 1],
            [1, 1, 1],
          ],
        ],
      ],
    ],
    edges: [
      [[[0]]],
      [[[1, 0]]],
      [
        [
          [1, 2],
          [0, 4],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 6)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i === j && i % 9 === 0 ? 0 : 1)))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      const r0 = g[0].includes(0);
      const c0 = g.some((r) => r[0] === 0);
      for (let i = 1; i < g.length; i++)
        for (let j = 1; j < g[0].length; j++) if (g[i][j] === 0) g[i][0] = g[0][j] = 0;
      for (let i = 1; i < g.length; i++)
        for (let j = 1; j < g[0].length; j++) if (!g[i][0] || !g[0][j]) g[i][j] = 0;
      if (r0) g[0].fill(0);
      if (c0) for (const r of g) r[0] = 0;
      return g;
    },
    brute: (g) =>
      g.map((r, i) => r.map((x, j) => (g[i].includes(0) || g.some((q) => q[j] === 0) ? 0 : x))),
    hints: [
      'Why does setting zeros as you go give a wrong result?',
      'New zeros look like original ones. So first record which rows and columns are affected.',
      'You can store those marks in the first row and first column. Remember separately whether those two had zeros themselves.',
    ],
    approach:
      'Use the first row and column as notes: a zero there means that whole line goes dark. Two flags hold the original state of the first row and column, which are handled last.',
    cost: ['O(rows · columns)', 'O(1)'],
  }),
  problem({
    title: 'Colony tomorrow',
    level: 'Medium',
    pattern: matrix,
    say: "Each cell is alive (`1`) or empty (`0`) and has up to eight neighbours. Tomorrow, a living cell survives with two or three living neighbours, and an empty cell comes alive with exactly three. All others are empty. Everything changes at once. Return tomorrow's colony.",
    limits: ['1 ≤ rows, columns ≤ 300'],
    sig: 'colonyTomorrow(colony: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [0, 1, 0],
            [0, 1, 0],
            [0, 1, 0],
          ],
        ],
      ],
    ],
    edges: [
      [[[1]]],
      [
        [
          [1, 1],
          [1, 0],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 1)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i * 7 + j * 3) % 2))],
    maxN: 300,
    growth: 2,
    solve: (g) => {
      const [h, w] = [g.length, g[0].length];
      for (let i = 0; i < h; i++)
        for (let j = 0; j < w; j++) {
          let c = 0;
          for (let a = Math.max(0, i - 1); a <= Math.min(h - 1, i + 1); a++)
            for (let b = Math.max(0, j - 1); b <= Math.min(w - 1, j + 1); b++)
              if (a !== i || b !== j) c += g[a][b] & 1;
          if (c === 3 || (c === 2 && g[i][j] & 1)) g[i][j] |= 2;
        }
      return g.map((r) => r.map((x) => x >> 1));
    },
    brute: (g) =>
      g.map((r, i) =>
        r.map((x, j) => {
          const c = [-1, 0, 1]
            .flatMap((a) => [-1, 0, 1].map((b) => (a || b ? (g[i + a]?.[j + b] ?? 0) : 0)))
            .reduce((p, q) => p + q);
          return c === 3 || (x && c === 2) ? 1 : 0;
        }),
      ),
    hints: [
      'If you update cells one by one, what goes wrong?',
      'Later cells see new values instead of old ones. A copy fixes it. Can you do without?',
      'Store tomorrow in a second bit of each number. Count neighbours with the first bit only, then shift everything.',
    ],
    approach:
      'Each number has room for two states: bit 0 for today and bit 1 for tomorrow. After one pass, a shift moves tomorrow into place with no second grid.',
    cost: ['O(rows · columns)', 'O(1)'],
  }),
  problem({
    title: 'Sum of any window',
    level: 'Medium',
    pattern: matrix,
    say: 'A building front shows a number in every pane. Each query `[top, left, bottom, right]` asks for the sum inside that rectangle, edges included. Return all answers.',
    limits: ['1 ≤ rows, columns ≤ 200', '1 ≤ queries.length ≤ 20,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'windowSums(front: int[][], queries: int[][]) -> int[]',
    samples: [
      [
        [
          [
            [3, 0, 1],
            [5, 6, 3],
            [1, 2, 0],
          ],
          [
            [0, 0, 1, 1],
            [1, 1, 2, 2],
          ],
        ],
      ],
    ],
    edges: [[[[5]], [[0, 0, 0, 0]]]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [
        grid(r, h, w, -5, 5),
        seq(one(n), () => {
          const a = r.int(0, h - 1);
          const b = r.int(0, w - 1);
          return [a, b, r.int(a, h - 1), r.int(b, w - 1)];
        }),
      ];
    },
    scale: (n) => [
      seq(n, (i) => seq(n, (j) => (i * j) % 1000)),
      seq(100 * n, (i) => [i % (n >> 1), (i * 3) % (n >> 1), n - 1, n - 1]),
    ],
    maxN: 200,
    growth: 2,
    solve: (g, q) => {
      const p = [new Array(g[0].length + 1).fill(0)];
      g.forEach((r, i) => {
        p.push([0]);
        r.forEach((x, j) => {
          p[i + 1].push(x + p[i][j + 1] + p[i + 1][j] - p[i][j]);
        });
      });
      return q.map(([a, b, c, d]) => p[c + 1][d + 1] - p[a][d + 1] - p[c + 1][b] + p[a][b]);
    },
    brute: (g, q) =>
      q.map(([a, b, c, d]) => sum(g.slice(a, c + 1).flatMap((r) => r.slice(b, d + 1)))),
    hints: [
      'On one row you would use running totals. What is the same idea in two directions?',
      'Store the sum of the rectangle from the corner to each cell.',
      'A window is the big rectangle, minus the part above, minus the part to the left, plus the corner you removed twice.',
    ],
    approach:
      'Two-dimensional running totals make each query four lookups. An extra row and column of zeros removes the special cases at the edges.',
    cost: ['O(rows · columns + queries)', 'O(rows · columns)'],
  }),
  problem({
    title: 'Diagonal reading',
    level: 'Medium',
    pattern: matrix,
    say: 'Read a grid along its diagonals. Start at the top left, go **up and to the right** on the first diagonal, down and to the left on the next, and keep alternating. Return the values in order.',
    limits: ['1 ≤ rows, columns ≤ 400', '−1,000 ≤ value ≤ 1,000'],
    sig: 'diagonalReading(page: int[][]) -> int[]',
    samples: [
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
      ],
    ],
    edges: [[[[1]]], [[[1, 2]]], [[[1], [2]]]],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, -9, 9)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j) % 1000))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      const [h, w] = [g.length, g[0].length];
      const out = [];
      for (let s = 0; s < h + w - 1; s++) {
        const d = [];
        for (let i = Math.max(0, s - w + 1); i <= Math.min(h - 1, s); i++) d.push(g[i][s - i]);
        if (s % 2 === 0) d.reverse();
        for (const x of d) out.push(x);
      }
      return out;
    },
    brute: (g) =>
      g
        .flatMap((r, i) => r.map((v, j) => [i + j, (i + j) % 2 ? i : j, v]))
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map((x) => x[2]),
    hints: [
      'What do all cells on one diagonal have in common?',
      'Row plus column is the same.',
      'Go through the sums from 0 up, collect each diagonal, and reverse every second one.',
    ],
    approach:
      'Group cells by `row + column`. For each sum, the possible rows run from `max(0, sum − columns + 1)` to `min(rows − 1, sum)`. Reversing alternate groups gives the zigzag.',
    cost: ['O(rows · columns)', 'O(min(rows, columns))'],
  }),
  problem({
    title: 'When the group chat is complete',
    level: 'Medium',
    pattern: graphs,
    say: 'Log entries `[time, a, b]` say when two of `n` people became friends. The log is not in order. Return the earliest time at which everyone is connected through friends of friends, or −1 if that never happens.',
    limits: ['2 ≤ n ≤ 10,000', '1 ≤ log.length ≤ 50,000', '0 ≤ time ≤ 1,000,000,000'],
    sig: 'chatComplete(n: int, log: int[][]) -> int',
    samples: [
      [
        [
          3,
          [
            [5, 1, 2],
            [2, 0, 1],
          ],
        ],
      ],
      [[3, [[1, 0, 1]]]],
    ],
    edges: [
      [2, [[0, 0, 1]]],
      [
        2,
        [
          [9, 0, 1],
          [3, 1, 0],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(two(n), 12);
      return [
        k,
        seq(r.int(k, 3 * k), () => {
          const a = r.int(0, k - 1);
          return [r.int(0, 50), a, (a + r.int(1, k - 1)) % k];
        }),
      ];
    },
    scale: (n) => [n, seq(n - 1, (i) => [noise(i, 1_000_000), i, i + 1])],
    maxN: 10_000,
    solve: (n, log) => {
      const f = finder(n);
      let left = n;
      for (const [t, a, b] of log.sort((x, y) => x[0] - y[0]))
        if (f.join(a, b) && --left === 1) return t;
      return -1;
    },
    brute: (n, log) => {
      for (const t of [...new Set(log.map((x) => x[0]))].sort(up)) {
        const d = floyd(
          n,
          log.filter((x) => x[0] <= t).map(([, a, b]) => [a, b]),
        );
        if (d[0].every((x) => x < Infinity)) return t;
      }
      return -1;
    },
    hints: [
      'In what order should you read the log?',
      'By time. After each friendship, what do you need to know?',
      'How many separate groups are left. Use union-find, and return the time when the count drops to one.',
    ],
    approach:
      'Sort by time and join groups one entry at a time. The number of groups falls only when two different ones join, so the moment it reaches one is the answer.',
    cost: ['O(log.length · log log.length)', 'O(n)'],
  }),
  problem({
    title: 'Fence around the field',
    level: 'Easy',
    pattern: matrix,
    say: 'Cells with `1` are your field, and `0` is not. Every side of a field cell that does not touch another field cell needs one metre of fence, including sides on the border of the map. Return the total length of fence.',
    limits: ['1 ≤ rows, columns ≤ 400'],
    sig: 'fenceLength(map: int[][]) -> int',
    samples: [
      [
        [
          [
            [0, 1, 0],
            [1, 1, 1],
          ],
        ],
      ],
      [[[[1]]]],
    ],
    edges: [
      [[[0]]],
      [[[1, 1]]],
      [
        [
          [1, 0],
          [0, 1],
        ],
      ],
    ],
    random: (r, n) => {
      const [h, w] = box(r, n);
      return [grid(r, h, w, 0, 1)];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => (i + j) % 2))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      let c = 0;
      g.forEach((row, i) => {
        row.forEach((x, j) => {
          if (x) c += 4 - 2 * ((i && g[i - 1][j]) + (j && row[j - 1]));
        });
      });
      return c;
    },
    brute: (g) =>
      sum(
        g.flatMap((row, i) =>
          row.map((x, j) => (x ? around(i, j).filter(([a, b]) => !g[a]?.[b]).length : 0)),
        ),
      ),
    hints: [
      'How much fence does a single cell on its own need?',
      'Four metres. What does a neighbour change?',
      'Each pair of touching field cells removes two sides. Count only the neighbours above and to the left, so each pair is seen once.',
    ],
    approach:
      'Start with four sides for each field cell and take off two for every touching pair. Looking only up and left counts each pair exactly once.',
    cost: ['O(rows · columns)', 'O(1)'],
  }),
];
