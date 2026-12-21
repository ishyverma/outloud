import type { Rng } from '../rng.ts';
import type { Problem } from '../types.ts';

type Tree = (number | null)[];

/** Level-order array with nulls, trailing nulls removed. */
function randomTree(r: Rng, size: number): Tree {
  if (size === 0) return [];
  const out: Tree = [r.int(-9, 9)];
  let open = 2;
  let made = 1;
  while (open > 0 && made < size) {
    open--;
    if (r.int(0, 3)) {
      out.push(r.int(-9, 9));
      made++;
      open += 2;
    } else out.push(null);
  }
  while (out.at(-1) === null) out.pop();
  return out;
}

interface Node {
  val: number;
  left?: Node;
  right?: Node;
}
function build(a: Tree): Node | undefined {
  if (a.length === 0) return undefined;
  const root: Node = { val: a[0] as number };
  const queue = [root];
  let i = 1;
  for (let head = 0; i < a.length; head++) {
    const node = queue[head] as Node;
    for (const side of ['left', 'right'] as const) {
      const v = a[i++];
      if (v !== null && v !== undefined) {
        node[side] = { val: v };
        queue.push(node[side]);
      }
    }
  }
  return root;
}
const fullTree = (n: number): Tree => Array.from({ length: n }, (_, i) => i % 1000);

export const reverseConvoy: Problem = {
  slug: 'turn-the-convoy-around',
  title: 'Turn the convoy around',
  difficulty: 'Easy',
  pattern: 'Linked list',
  companies: ['amazon', 'microsoft', 'meta'],
  statement: `A convoy is a singly linked list in which each truck knows only the truck behind it. Turn the convoy around **by relinking the nodes** and return the new head. The list may be empty.`,
  constraints: ['0 ≤ number of nodes ≤ 50,000', '−1,000,000 ≤ node value ≤ 1,000,000'],
  signature: {
    name: 'turnAround',
    params: [{ name: 'head', type: 'ListNode' }],
    returns: 'ListNode',
  },
  samples: [{ input: [[1, 2, 3, 4]] }, { input: [[]], note: 'An empty convoy stays empty.' }],
  edges: [[[1]], [[1, 2]], [[5, 5]]],
  random: (r, n) => [r.ints(n, -9, 9)],
  scale: (n) => [Array.from({ length: n }, (_, i) => i)],
  maxN: 50_000,
  targetGrowth: 1,
  solve: (list: number[]) => [...list].reverse(),
  brute: (list: number[]) => list.map((_, i) => list[list.length - 1 - i]),
  hints: [
    'Turn one link around by hand. What did you just lose access to?',
    'Save the next node before you overwrite the link. How many nodes do you need to hold at once?',
    'Three names: `prev`, `node`, `next`. Save next, point node at prev, move both forward. At the end `prev` is the head.',
  ],
  approach: `Walk the list carrying the previous node. At each step, save \`next\`, point the current node back at \`prev\`, then advance. When the current node runs out, \`prev\` is the new head.

The recursive version is short but uses O(n) stack, which overflows on long lists in many languages.`,
  complexity: { time: 'O(n)', space: 'O(1)' },
};

export const rightSkyline: Problem = {
  slug: 'view-from-the-right',
  title: 'View from the right',
  difficulty: 'Medium',
  pattern: 'Trees',
  companies: ['meta', 'amazon'],
  statement: `Stand to the right of a binary tree and look left. On each level you see only the rightmost node. Return the values you see, from top to bottom.`,
  constraints: ['0 ≤ number of nodes ≤ 50,000', '−1,000 ≤ node value ≤ 1,000'],
  signature: {
    name: 'viewFromRight',
    params: [{ name: 'root', type: 'TreeNode' }],
    returns: 'int[]',
  },
  samples: [
    {
      input: [[1, 2, 3, null, 5]],
      note: '5 is on the left side, but nothing on its level hides it.',
    },
    { input: [[]] },
  ],
  edges: [[[1]], [[1, 2]], [[1, 2, 3, 4]], [[1, null, 3]]],
  random: (r, n) => [randomTree(r, n)],
  scale: (n) => [fullTree(n)],
  maxN: 50_000,
  targetGrowth: 1,
  solve: (a: Tree) => {
    const out: number[] = [];
    let level = [build(a)].filter((x) => x !== undefined);
    while (level.length) {
      out.push((level.at(-1) as Node).val);
      level = level.flatMap((n) => [n.left, n.right]).filter((x) => x !== undefined);
    }
    return out;
  },
  brute: (a: Tree) => {
    const seen: number[] = [];
    const walk = (n: Node | undefined, d: number) => {
      if (!n) return;
      seen[d] = n.val;
      walk(n.left, d + 1);
      walk(n.right, d + 1);
    };
    walk(build(a), 0);
    return seen;
  },
  hints: [
    'Following right children alone fails on the first example. Why?',
    'You need exactly one node per depth. Which traversal handles one depth at a time?',
    'Go level by level and keep the last node of each. Or go depth-first, right child first, and keep the first node at each new depth.',
  ],
  approach: `Traverse level by level. The queue's size at the start of a round is the width of the level, so the last node you take in that round is the visible one.

A depth-first walk that visits the right child first also works: the first node you reach at each new depth is visible. It uses O(height) memory instead of O(width).`,
  complexity: { time: 'O(n)', space: 'O(width)' },
};

export const orderedTree: Problem = {
  slug: 'is-the-index-intact',
  title: 'Is the index intact?',
  difficulty: 'Medium',
  pattern: 'Trees',
  companies: ['amazon', 'microsoft', 'meta'],
  statement: `A database stores an index as a binary search tree. For every node, **all** values in its left subtree must be strictly smaller and **all** values in its right subtree strictly larger.

Return whether the index is intact. An empty index is intact.`,
  constraints: ['0 ≤ number of nodes ≤ 50,000', '−2,147,483,648 ≤ node value ≤ 2,147,483,647'],
  signature: { name: 'indexIntact', params: [{ name: 'root', type: 'TreeNode' }], returns: 'bool' },
  samples: [
    { input: [[5, 3, 8, 1, 4]] },
    {
      input: [[5, 3, 8, null, 6]],
      note: '6 is larger than its parent 3, but it sits in the left subtree of 5.',
    },
  ],
  edges: [
    [[]],
    [[1]],
    [[2, 2]],
    [[2147483647]],
    [[-2147483648, null, 2147483647]],
    [[5, 4, 6, null, null, 3, 7]],
  ],
  random: (r, n) => {
    const t = randomTree(r, n);
    if (r.int(0, 2) === 0) return [t];
    // Fill the same shape in sorted order, which makes a valid index.
    const root = build(t);
    let next = -n;
    const walk = (x?: Node) => {
      if (!x) return;
      walk(x.left);
      next += r.int(1, 2);
      x.val = next;
      walk(x.right);
    };
    walk(root);
    const out: Tree = [];
    const queue: (Node | undefined)[] = [root];
    while (queue.some((x) => x)) {
      const x = queue.shift();
      out.push(x ? x.val : null);
      if (x) queue.push(x.left, x.right);
    }
    while (out.at(-1) === null) out.pop();
    return [out];
  },
  scale: (n) => {
    const out: number[] = new Array(n);
    let next = 0;
    const walk = (i: number) => {
      if (i >= n) return;
      walk(2 * i + 1);
      out[i] = next++;
      walk(2 * i + 2);
    };
    walk(0);
    return [out];
  },
  maxN: 50_000,
  targetGrowth: 1,
  solve: (a: Tree) => {
    const ok = (n: Node | undefined, lo: number, hi: number): boolean =>
      !n || (lo < n.val && n.val < hi && ok(n.left, lo, n.val) && ok(n.right, n.val, hi));
    return ok(build(a), Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
  },
  brute: (a: Tree) => {
    const values: number[] = [];
    const walk = (n?: Node) => {
      if (!n) return;
      walk(n.left);
      values.push(n.val);
      walk(n.right);
    };
    walk(build(a));
    return values.every((v, i) => i === 0 || (values[i - 1] as number) < v);
  },
  hints: [
    'Comparing a node with its two children passes the second example. What did it miss?',
    'Every ancestor puts a limit on the node, not just the parent. How can you carry those limits down?',
    'Pass down a range (low, high). Going left lowers `high` to the node value, and going right raises `low`.',
  ],
  approach: `Each step down narrows the range of legal values, so pass \`(low, high)\` to the children. Alternatively, an in-order walk of a valid index is strictly increasing, so compare each value with the previous one.

The extreme integer values are in the tests on purpose. Starting the range at the 32-bit minimum and maximum rejects valid indexes, so use wider integers or "no limit".`,
  complexity: { time: 'O(n)', space: 'O(height)' },
};
