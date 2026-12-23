// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import {
  build,
  flat,
  fullTree,
  inorder,
  letters,
  nodesOf,
  noise,
  one,
  ordered,
  randomTree,
  seq,
  sum,
  up,
} from './kit.ts';

const lists = 'Linked list';
const trees = 'Trees';
const tries = 'Tries';
const small = ['0 ≤ number of nodes ≤ 50,000', '−1,000 ≤ node value ≤ 1,000'];
const some = ['1 ≤ number of nodes ≤ 50,000', '−1,000 ≤ node value ≤ 1,000'];
const inTree = {
  random: (r, n) => [randomTree(r, one(n))],
  scale: (n) => [fullTree(n)],
  maxN: 50_000,
};
const inList = {
  random: (r, n) => [r.ints(n, -5, 5)],
  scale: (n) => [seq(n, (i) => noise(i, 1000))],
  maxN: 50_000,
};
/** Real nodes, so list solutions relink instead of copying arrays. */
const link = (a) => {
  let h = null;
  for (let i = a.length - 1; i >= 0; i--) h = { val: a[i], next: h };
  return h;
};
const read = (h) => {
  const out = [];
  for (let x = h; x; x = x.next) out.push(x.val);
  return out;
};
const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
const levels = (root) => {
  const out = [];
  for (const { n, depth } of nodesOf(root)) {
    out[depth] ??= [];
    out[depth].push(n.val);
  }
  return out;
};
const distinct = (r, n) => {
  const t = randomTree(r, n);
  const v = r.shuffle(seq(t.length + 5, (i) => i - 3));
  return t.map((x, i) => (x === null ? null : v[i]));
};
const paths = (n) =>
  n
    ? n.left || n.right
      ? [...paths(n.left), ...paths(n.right)].map((p) => [n.val, ...p])
      : [[n.val]]
    : [];
const parents = (root) => {
  const up2 = new Map([[root, null]]);
  for (const { n } of nodesOf(root)) for (const c of [n.left, n.right]) if (c) up2.set(c, n);
  return up2;
};
const makeTrie = (words) => {
  const root = {};
  for (const w of words) {
    let t = root;
    for (const c of w) {
      t[c] ??= { count: 0 };
      t = t[c];
      t.count++;
    }
    t.end = (t.end ?? 0) + 1;
  }
  return root;
};

export default [
  problem({
    title: 'Zip two sorted trains',
    level: 'Easy',
    pattern: lists,
    say: 'Two trains are linked lists of wagons sorted by weight. Join them into one sorted train by relinking the wagons, and return its head.',
    limits: ['0 ≤ wagons in each ≤ 50,000', '−1,000,000 ≤ weight ≤ 1,000,000'],
    sig: 'zipTrains(a: ListNode, b: ListNode) -> ListNode',
    samples: [
      [
        [
          [1, 2, 4],
          [1, 3, 4],
        ],
      ],
      [[[], [0]]],
    ],
    edges: [
      [[], []],
      [[1], []],
      [[5], [1, 2]],
    ],
    random: (r, n) => [r.ints(n, -9, 9).sort(up), r.ints(r.int(0, n), -9, 9).sort(up)],
    scale: (n) => [seq(n, (i) => 2 * i), seq(n, (i) => 2 * i + 1)],
    maxN: 50_000,
    solve: (a, b) => {
      const d = {};
      let t = d;
      let [x, y] = [link(a), link(b)];
      while (x && y) {
        if (x.val <= y.val) {
          t.next = x;
          x = x.next;
        } else {
          t.next = y;
          y = y.next;
        }
        t = t.next;
      }
      t.next = x ?? y;
      return read(d.next);
    },
    brute: (a, b) => [...a, ...b].sort(up),
    hints: [
      'Which wagon leads the new train?',
      'One of the two heads. A temporary first wagon saves you from treating it specially.',
      'Attach the smaller head, move that train on, and attach whatever is left at the end.',
    ],
    approach:
      'Start from a dummy node so the first wagon is not a special case. Keep linking the smaller head, then hang on the rest of the other train.',
    cost: ['O(n + m)', 'O(1)'],
  }),
  problem({
    title: 'Drop the wagon near the end',
    level: 'Medium',
    pattern: lists,
    say: 'Remove the `k`-th wagon counting **from the end** and return the head. Try to do it in one pass.',
    limits: ['1 ≤ k ≤ number of wagons ≤ 50,000', '−1,000,000 ≤ value ≤ 1,000,000'],
    sig: 'dropWagon(head: ListNode, k: int) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5], 2]], [[[1], 1]]],
    edges: [
      [[1, 2], 2],
      [[1, 2], 1],
    ],
    random: (r, n) => [r.ints(one(n), -9, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => i), n >> 1],
    maxN: 50_000,
    solve: (a, k) => {
      const d = { next: link(a) };
      let f = d;
      let s = d;
      for (let i = 0; i < k; i++) f = f.next;
      while (f.next) {
        f = f.next;
        s = s.next;
      }
      s.next = s.next.next;
      return read(d.next);
    },
    brute: (a, k) => a.filter((_, i) => i !== a.length - k),
    hints: [
      'You cannot see the end from the start. What if someone walked ahead of you?',
      'Keep two pointers exactly k apart.',
      'When the front one reaches the last node, the other stands just before the one to remove. A dummy node covers removing the head.',
    ],
    approach:
      'Send one pointer k steps ahead, then move both. When the leader is at the end, the follower is right before the target. The dummy node makes removing the first wagon ordinary.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Halfway marker',
    level: 'Easy',
    pattern: lists,
    say: 'Return the second half of a list, starting from its middle node. With an even number of nodes, start from the **second** of the two middle ones.',
    limits: ['1 ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'fromMiddle(head: ListNode) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5]]], [[[1, 2, 3, 4]]]],
    edges: [[[1]], [[1, 2]]],
    ...inList,
    random: (r, n) => [r.ints(one(n), -5, 5)],
    solve: (a) => {
      let s = link(a);
      let f = s;
      while (f?.next) {
        s = s.next;
        f = f.next.next;
      }
      return read(s);
    },
    brute: (a) => a.slice(Math.floor(a.length / 2)),
    hints: [
      'Counting first takes two passes. Could two walkers do it in one?',
      'If one walks twice as fast, where is the other when the fast one finishes?',
      'Move slow by one and fast by two, until fast or fast.next is empty.',
    ],
    approach:
      'The slow pointer covers half the distance of the fast one. The loop condition decides which middle you get when the count is even, so test it with two nodes.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Mirror list',
    level: 'Medium',
    pattern: lists,
    say: 'Return whether a linked list reads the same from both ends. Aim for constant extra memory.',
    limits: ['1 ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'mirrorList(head: ListNode) -> bool',
    samples: [[[[1, 2, 2, 1]]], [[[1, 2]]]],
    edges: [[[1]], [[1, 2, 1]], [[1, 1, 2]]],
    random: (r, n) => {
      const h = r.ints(one(n >> 1), 0, 2);
      return [r.int(0, 1) ? [...h, ...[...h].reverse()] : r.ints(one(n), 0, 1)];
    },
    scale: (n) => [new Array(n).fill(1)],
    maxN: 50_000,
    solve: (a) => {
      let s = link(a);
      let h = s;
      let f = s;
      while (f?.next) {
        s = s.next;
        f = f.next.next;
      }
      let p = null;
      while (s) {
        const t = s.next;
        s.next = p;
        p = s;
        s = t;
      }
      while (p) {
        if (p.val !== h.val) return false;
        p = p.next;
        h = h.next;
      }
      return true;
    },
    brute: (a) => a.every((x, i) => x === a[a.length - 1 - i]),
    hints: [
      'You cannot walk backwards. Which part would you need to read in reverse?',
      'Only the second half.',
      'Find the middle, reverse the second half, and compare it with the first.',
    ],
    approach:
      'It combines three small moves: find the middle with slow and fast pointers, reverse from there, and compare. Reverse it back afterwards if the caller still needs the list.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Shuffle from both ends',
    level: 'Medium',
    pattern: lists,
    say: 'Rearrange a list so it goes first, last, second, second to last, and so on. Relink the nodes and return the head.',
    limits: ['1 ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'shuffleEnds(head: ListNode) -> ListNode',
    samples: [[[[1, 2, 3, 4]]], [[[1, 2, 3, 4, 5]]]],
    edges: [[[1]], [[1, 2]], [[1, 2, 3]]],
    ...inList,
    random: (r, n) => [r.ints(one(n), -5, 5)],
    solve: (a) => {
      const h = link(a);
      let s = h;
      let f = h;
      while (f.next?.next) {
        s = s.next;
        f = f.next.next;
      }
      let c = s.next;
      s.next = null;
      let p = null;
      while (c) {
        const t = c.next;
        c.next = p;
        p = c;
        c = t;
      }
      let x = h;
      while (p) {
        const [m, n] = [x.next, p.next];
        x.next = p;
        p.next = m;
        x = m;
        p = n;
      }
      return read(h);
    },
    brute: (a) => {
      const l = [...a];
      const out = [];
      while (l.length) {
        out.push(l.shift());
        if (l.length) out.push(l.pop());
      }
      return out;
    },
    hints: [
      'Half of the nodes are used in reverse order. Which half?',
      'The second. Once it is reversed, what is left to do?',
      'Split at the middle, reverse the second half, then weave the two together.',
    ],
    approach:
      'Find the middle, cut, reverse the second half and take nodes from each in turn. Cutting the first half matters, or you create a loop.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Add two odometers',
    level: 'Medium',
    pattern: lists,
    say: 'Two numbers are stored as linked lists of digits with the **ones digit first**. Return their sum in the same form.',
    limits: ['1 ≤ digits in each ≤ 50,000', '0 ≤ digit ≤ 9', 'No unnecessary zeros at the end'],
    sig: 'addOdometers(a: ListNode, b: ListNode) -> ListNode',
    samples: [
      [
        [
          [2, 4, 3],
          [5, 6, 4],
        ],
        '342 + 465 = 807.',
      ],
      [[[9, 9], [1]]],
    ],
    edges: [
      [[0], [0]],
      [[5], [5]],
    ],
    random: (r, n) => {
      const num = (k) => {
        const d = r.ints(k, 0, 9);
        if (k > 1 && d.at(-1) === 0) d[k - 1] = 1;
        return d;
      };
      return [num(one(n)), num(r.int(1, one(n)))];
    },
    scale: (n) => [new Array(n).fill(9), [1]],
    maxN: 50_000,
    solve: (a, b) => {
      let [x, y] = [link(a), link(b)];
      const d = {};
      let t = d;
      let c = 0;
      while (x || y || c) {
        c += (x?.val ?? 0) + (y?.val ?? 0);
        t.next = { val: c % 10 };
        t = t.next;
        c = Math.floor(c / 10);
        x = x?.next;
        y = y?.next;
      }
      return read(d.next);
    },
    brute: (a, b) => {
      const n = (d) => BigInt([...d].reverse().join(''));
      return [...String(n(a) + n(b))].reverse().map(Number);
    },
    hints: [
      'Why is having the ones digit first helpful?',
      'You can add from the front, the way you do on paper.',
      'Loop while either list has digits or there is a carry. Treat a missing digit as 0.',
    ],
    approach:
      'Column addition with a carry. Putting the carry in the loop condition handles the extra digit at the end without special code.',
    cost: ['O(n + m)', 'O(n + m)'],
  }),
  problem({
    title: 'Swap dance partners',
    level: 'Medium',
    pattern: lists,
    say: 'Swap every two neighbouring nodes by relinking them. If one is left at the end, it stays. Return the head.',
    limits: ['0 ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'swapPartners(head: ListNode) -> ListNode',
    samples: [[[[1, 2, 3, 4]]], [[[1, 2, 3]]]],
    edges: [[[]], [[1]]],
    ...inList,
    solve: (a) => {
      const d = { next: link(a) };
      let p = d;
      while (p.next?.next) {
        const x = p.next;
        const y = x.next;
        x.next = y.next;
        y.next = x;
        p.next = y;
        p = x;
      }
      return read(d.next);
    },
    brute: (a) => a.map((x, i) => (i % 2 ? a[i - 1] : (a[i + 1] ?? x))),
    hints: [
      'Swap one pair on paper. How many links change?',
      'Three, including the one that points at the pair.',
      'Keep the node before the pair. Relink the three, then step to the end of the swapped pair. A dummy node helps at the start.',
    ],
    approach:
      'For `p → x → y → rest`, make it `p → y → x → rest`. Then `x` is the node before the next pair.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Reverse in blocks',
    level: 'Hard',
    pattern: lists,
    say: 'Reverse the nodes of a list in blocks of `size`. A shorter block at the end stays as it is. Return the head.',
    limits: ['1 ≤ size ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'reverseBlocks(head: ListNode, size: int) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5], 2]], [[[1, 2, 3, 4, 5], 3]]],
    edges: [
      [[1], 1],
      [[1, 2], 2],
      [[1, 2, 3], 1],
    ],
    random: (r, n) => [r.ints(one(n), -9, 9), r.int(1, one(n))],
    scale: (n) => [seq(n, (i) => i % 1000), 7],
    maxN: 50_000,
    solve: (a, k) => {
      const d = { next: link(a) };
      let g = d;
      for (;;) {
        let e = g;
        for (let i = 0; i < k && e; i++) e = e.next;
        if (!e) return read(d.next);
        const first = g.next;
        let p = e.next;
        let c = first;
        const stop = e.next;
        while (c !== stop) {
          const t = c.next;
          c.next = p;
          p = c;
          c = t;
        }
        g.next = p;
        g = first;
      }
    },
    brute: (a, k) => {
      const out = [];
      for (let i = 0; i < a.length; i += k) {
        const b = a.slice(i, i + k);
        out.push(...(b.length === k ? b.reverse() : b));
      }
      return out;
    },
    hints: [
      'Before reversing a block, what must you check?',
      'That it is full. Then you need the nodes on both sides of it.',
      'Find the last node of the block, reverse up to it, link the previous part to the new front, and continue from the old front.',
    ],
    approach:
      'Handle one block at a time, remembering the node just before it. Starting the reversal with `prev` set to the node after the block joins that side for you.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Rotate the train',
    level: 'Medium',
    pattern: lists,
    say: 'Move the last wagon to the front, `times` times over, and return the head.',
    limits: [
      '0 ≤ number of wagons ≤ 50,000',
      '0 ≤ times ≤ 2,000,000,000',
      '−1,000 ≤ value ≤ 1,000',
    ],
    sig: 'rotateTrain(head: ListNode, times: int) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5], 2]], [[[0, 1, 2], 4]]],
    edges: [
      [[], 3],
      [[1], 9],
      [[1, 2], 2],
    ],
    random: (r, n) => [r.ints(n, -9, 9), r.int(0, 20)],
    scale: (n) => [seq(n, (i) => i % 1000), 1_999_999_999],
    maxN: 50_000,
    solve: (a, k) => {
      const h = link(a);
      if (!h) return [];
      let n = 1;
      let t = h;
      while (t.next) {
        t = t.next;
        n++;
      }
      t.next = h;
      for (let i = 0; i < n - (k % n); i++) t = t.next;
      const s = t.next;
      t.next = null;
      return read(s);
    },
    brute: (a, k) => {
      const l = [...a];
      for (let i = 0; i < k && l.length; i++) l.unshift(l.pop());
      return l;
    },
    hints: [
      'Two billion moves is far too many. When does the train look the same again?',
      'After as many moves as it has wagons, so only the remainder counts.',
      'Join the end to the front to make a circle, walk to the new last wagon, and cut there.',
    ],
    approach:
      'Count the wagons and close the circle. The new last wagon is `n − (times mod n)` steps along from the old one. An empty train needs its own check, because of the remainder.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Light parcels first',
    level: 'Medium',
    pattern: lists,
    say: 'Move every parcel lighter than `limit` ahead of the others. Both groups keep their original order. Return the head.',
    limits: ['0 ≤ number of parcels ≤ 50,000', '−1,000 ≤ value, limit ≤ 1,000'],
    sig: 'lightFirst(head: ListNode, limit: int) -> ListNode',
    samples: [[[[1, 4, 3, 2, 5, 2], 3]]],
    edges: [
      [[], 1],
      [[2, 1], 2],
      [[1, 1], 5],
    ],
    random: (r, n) => [r.ints(n, -5, 5), r.int(-5, 5)],
    scale: (n) => [seq(n, (i) => i % 1000), 500],
    maxN: 50_000,
    solve: (a, k) => {
      const l = {};
      const m = {};
      let [p, q] = [l, m];
      for (let x = link(a); x; x = x.next)
        if (x.val < k) {
          p.next = x;
          p = x;
        } else {
          q.next = x;
          q = x;
        }
      q.next = null;
      p.next = m.next;
      return read(l.next);
    },
    brute: (a, k) => [...a.filter((x) => x < k), ...a.filter((x) => x >= k)],
    hints: [
      'Swapping nodes around one list gets messy. What if you built two?',
      'One for light parcels and one for the rest.',
      'Append each node to its list, end the second list, and join them.',
    ],
    approach:
      'Two dummy heads collect the two groups in order. End the heavy list with nothing, or an old link could form a loop.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Odd seats, then even',
    level: 'Medium',
    pattern: lists,
    say: 'Return a list with the nodes at positions 1, 3, 5 and so on first, followed by those at 2, 4, 6. It is the position that matters, not the value.',
    limits: ['0 ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'oddThenEven(head: ListNode) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5]]], [[[2, 1, 3, 5]]]],
    edges: [[[]], [[1]], [[1, 2]]],
    ...inList,
    solve: (a) => {
      const h = link(a);
      if (!h) return [];
      let o = h;
      const e0 = h.next;
      let e = e0;
      while (e?.next) {
        o.next = e.next;
        o = o.next;
        e.next = o.next;
        e = e.next;
      }
      o.next = e0;
      return read(h);
    },
    brute: (a) => [...a.filter((_, i) => i % 2 === 0), ...a.filter((_, i) => i % 2)],
    hints: [
      'Where does an odd node find the next odd one?',
      'Two links away, just past the even one.',
      'Weave two chains apart at the same time, remember where the even chain begins, and attach it at the end.',
    ],
    approach:
      'Advance the odd and even chains in turn, each skipping over the other. Save the even head before you start.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Only the one-offs',
    level: 'Medium',
    pattern: lists,
    say: 'A sorted list has repeated values. Remove **every** node whose value appears more than once, leaving only values that were unique. Return the head.',
    limits: [
      '0 ≤ number of nodes ≤ 50,000',
      '−1,000,000 ≤ value ≤ 1,000,000',
      'Sorted in increasing order',
    ],
    sig: 'onlyOneOffs(head: ListNode) -> ListNode',
    samples: [[[[1, 2, 3, 3, 4, 4, 5]]], [[[1, 1, 2]]]],
    edges: [[[]], [[1, 1]], [[1, 2, 2]]],
    random: (r, n) => [r.ints(n, -4, 4).sort(up)],
    scale: (n) => [seq(n, (i) => i - (i % 5 === 1 ? 1 : 0))],
    maxN: 50_000,
    solve: (a) => {
      const d = { next: link(a) };
      let p = d;
      while (p.next) {
        let x = p.next;
        if (x.next?.val === x.val) {
          const v = x.val;
          while (x?.val === v) x = x.next;
          p.next = x;
        } else p = x;
      }
      return read(d.next);
    },
    brute: (a) => a.filter((x) => a.indexOf(x) === a.lastIndexOf(x)),
    hints: [
      'Once you notice a repeat, the first copy has to go too. What do you need to remove it?',
      'The node before it.',
      'Keep the last safe node. When the next two are equal, skip that whole value. Only move the safe node when the next one is unique.',
    ],
    approach:
      'Look ahead from the last node known to be unique. After skipping a run, do not advance, since the next value may repeat as well.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Flip part of the queue',
    level: 'Medium',
    pattern: lists,
    say: 'Reverse only the nodes from position `from` to position `to`, counting from 1. Return the head.',
    limits: ['1 ≤ from ≤ to ≤ number of nodes ≤ 50,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'flipPart(head: ListNode, from: int, to: int) -> ListNode',
    samples: [[[[1, 2, 3, 4, 5], 2, 4]]],
    edges: [
      [[1], 1, 1],
      [[1, 2], 1, 2],
      [[1, 2, 3], 2, 3],
    ],
    random: (r, n) => {
      const i = r.int(1, one(n));
      return [r.ints(one(n), -9, 9), i, r.int(i, one(n))];
    },
    scale: (n) => [seq(n, (i) => i % 1000), n >> 2, n - 5],
    maxN: 50_000,
    solve: (a, l, r) => {
      const d = { next: link(a) };
      let p = d;
      for (let i = 1; i < l; i++) p = p.next;
      const c = p.next;
      for (let i = l; i < r; i++) {
        const m = c.next;
        c.next = m.next;
        m.next = p.next;
        p.next = m;
      }
      return read(d.next);
    },
    brute: (a, l, r) => [...a.slice(0, l - 1), ...a.slice(l - 1, r).reverse(), ...a.slice(r)],
    hints: [
      'Which two nodes outside the part will need new links?',
      'The one before it and the one after it.',
      'Stand before the part. Take the node after its first one and move it to the front of the part, `to − from` times.',
    ],
    approach:
      'Moving the next node to the front of the part, again and again, reverses it while the list stays connected throughout. A dummy node covers `from = 1`.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Sort the chain',
    level: 'Medium',
    pattern: lists,
    say: 'Sort a linked list in increasing order, in O(n log n) time.',
    limits: ['0 ≤ number of nodes ≤ 50,000', '−1,000,000 ≤ value ≤ 1,000,000'],
    sig: 'sortChain(head: ListNode) -> ListNode',
    samples: [[[[4, 2, 1, 3]]]],
    edges: [[[]], [[1]], [[2, 1]], [[1, 1]]],
    ...inList,
    scale: (n) => [seq(n, (i) => noise(i, 1_000_000))],
    solve: (a) => {
      const go = (h) => {
        if (!h?.next) return h;
        let s = h;
        let f = h.next;
        while (f?.next) {
          s = s.next;
          f = f.next.next;
        }
        let y = go(s.next);
        s.next = null;
        let x = go(h);
        const d = {};
        let t = d;
        while (x && y) {
          if (x.val <= y.val) {
            t.next = x;
            x = x.next;
          } else {
            t.next = y;
            y = y.next;
          }
          t = t.next;
        }
        t.next = x ?? y;
        return d.next;
      };
      return read(go(link(a)));
    },
    brute: (a) => [...a].sort(up),
    hints: [
      'Quick sort and heap sort jump around. Which sort only reads forward?',
      'Merge sort. You already know how to find the middle and how to merge.',
      'Split at the middle, sort each half, and merge them.',
    ],
    approach:
      'Merge sort suits lists because merging only relinks nodes. Start the fast pointer one step ahead, or a list of two never splits.',
    cost: ['O(n log n)', 'O(log n)'],
  }),
  problem({
    title: 'How deep is the cave',
    level: 'Easy',
    pattern: trees,
    say: 'Each cave chamber leads to at most two deeper ones. Return how many chambers are on the longest path from the entrance down.',
    limits: small,
    sig: 'caveDepth(root: TreeNode) -> int',
    samples: [[[[3, 9, 20, null, null, 15, 7]]], [[[]]]],
    edges: [[[1]], [[1, null, 2]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => height(build(t)),
    brute: (t) => levels(build(t)).length,
    hints: [
      'If you knew the depth of both branches, what is the depth here?',
      'One more than the deeper branch.',
      'An empty tree has depth 0. Otherwise it is 1 + max(left, right).',
    ],
    approach:
      'The definition is already recursive. Counting levels with a queue works too, and avoids deep recursion on long thin trees.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Nearest exit',
    level: 'Easy',
    pattern: trees,
    say: 'Exits are the chambers with nothing below them. Return how many chambers are on the **shortest** path from the entrance to an exit, or 0 for an empty cave.',
    limits: small,
    sig: 'nearestExit(root: TreeNode) -> int',
    samples: [
      [[[3, 9, 20, null, null, 15, 7]]],
      [[[1, 2]], 'The entrance is not an exit, because it leads to 2.'],
    ],
    edges: [[[]], [[1]], [[1, null, 2, null, 3]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      let l = [build(t)].filter(Boolean);
      for (let d = 1; l.length; d++) {
        if (l.some((n) => !n.left && !n.right)) return d;
        l = l.flatMap((n) => [n.left, n.right].filter(Boolean));
      }
      return 0;
    },
    brute: (t) => Math.min(...paths(build(t)).map((p) => p.length), t.length ? Infinity : 0),
    hints: [
      'Replacing max with min almost works. What goes wrong when one side is empty?',
      'A missing branch is not an exit.',
      'Go level by level and stop at the first chamber with no children.',
    ],
    approach:
      'Level order finds the nearest exit first and never looks deeper. The recursive version must ignore an empty side when the other exists.',
    cost: ['O(n)', 'O(width)'],
  }),
  problem({
    title: 'Mirror the mobile',
    level: 'Easy',
    pattern: trees,
    say: 'A hanging mobile is a binary tree. Swap left and right at every point and return it.',
    limits: small,
    sig: 'mirrorMobile(root: TreeNode) -> TreeNode',
    samples: [[[[4, 2, 7, 1, 3, 6, 9]]], [[[]]]],
    edges: [[[1]], [[1, 2]], [[1, null, 2]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      const go = (n) => {
        if (n) {
          [n.left, n.right] = [n.right, n.left];
          go(n.left);
          go(n.right);
        }
        return n;
      };
      return flat(go(build(t)));
    },
    brute: (t) => {
      const copy = (n) =>
        n ? { val: n.val, left: copy(n.right), right: copy(n.left) } : undefined;
      return flat(copy(build(t)));
    },
    hints: [
      'Mirror a tree with three nodes. What did you do?',
      'Swapped the two sides. And the sides themselves?',
      'Swap the children of every node, in any order.',
    ],
    approach:
      'Each node only needs its children swapped, and the order in which you visit nodes does not matter.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Identical twins',
    level: 'Easy',
    pattern: trees,
    say: 'Return whether two trees have the same shape and the same value at every position.',
    limits: small,
    sig: 'identicalTrees(a: TreeNode, b: TreeNode) -> bool',
    samples: [
      [
        [
          [1, 2, 3],
          [1, 2, 3],
        ],
      ],
      [
        [
          [1, 2],
          [1, null, 2],
        ],
      ],
    ],
    edges: [
      [[], []],
      [[1], []],
    ],
    random: (r, n) => {
      const t = randomTree(r, n, 0, 1);
      return [t, r.int(0, 1) ? t : randomTree(r, n, 0, 1)];
    },
    scale: (n) => [fullTree(n), fullTree(n)],
    maxN: 50_000,
    solve: (a, b) => {
      const go = (x, y) =>
        !x || !y ? x === y : x.val === y.val && go(x.left, y.left) && go(x.right, y.right);
      return go(build(a), build(b));
    },
    brute: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    hints: [
      'When are two empty trees the same? And one empty with one not?',
      'Settle those first. Then what has to match?',
      'The values, the left sides and the right sides.',
    ],
    approach:
      'Walk both together. Two empties match, one empty does not, and otherwise compare values and both sides.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Balanced butterfly',
    level: 'Easy',
    pattern: trees,
    say: 'Return whether a tree is a mirror image of itself around its centre.',
    limits: some,
    sig: 'isButterfly(root: TreeNode) -> bool',
    samples: [[[[1, 2, 2, 3, 4, 4, 3]]], [[[1, 2, 2, null, 3, null, 3]]]],
    edges: [[[1]], [[1, 2]], [[1, 2, 3]]],
    random: (r, n) => {
      const t = build(randomTree(r, one(n >> 1), 0, 1));
      const m = (x) => (x ? { val: x.val, left: m(x.right), right: m(x.left) } : undefined);
      return [r.int(0, 2) ? flat({ val: 0, left: t, right: m(t) }) : randomTree(r, one(n), 0, 1)];
    },
    scale: (n) => [new Array(n | 1).fill(1)],
    maxN: 49_999,
    solve: (t) => {
      const go = (x, y) =>
        !x || !y ? x === y : x.val === y.val && go(x.left, y.right) && go(x.right, y.left);
      const n = build(t);
      return go(n.left, n.right);
    },
    brute: (t) => {
      const m = (x) => (x ? { val: x.val, left: m(x.right), right: m(x.left) } : undefined);
      return JSON.stringify(flat(m(build(t)))) === JSON.stringify(t);
    },
    hints: [
      'Comparing each node with its own children tells you nothing. Which nodes should match?',
      'One on the far left with one on the far right.',
      'Walk two pointers: when one goes left, the other goes right.',
    ],
    approach:
      'Two subtrees mirror each other when their values match, the outer children mirror and the inner children mirror. Start with the two children of the root.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Longest walk in the tree house',
    level: 'Medium',
    pattern: trees,
    say: 'Rooms form a binary tree joined by ladders. Return the largest number of ladders on a path between any two rooms. The path may skip the root.',
    limits: some,
    sig: 'longestWalk(root: TreeNode) -> int',
    samples: [[[[1, 2, 3, 4, 5]], '4 to 2 to 1 to 3.']],
    edges: [[[1]], [[1, 2]], [[1, 2, null, 3, 4, 5, null, null, 6]]],
    ...inTree,
    solve: (t) => {
      let best = 0;
      const go = (n) => {
        if (!n) return 0;
        const l = go(n.left);
        const r = go(n.right);
        best = Math.max(best, l + r);
        return 1 + Math.max(l, r);
      };
      go(build(t));
      return best;
    },
    brute: (t) => Math.max(...nodesOf(build(t)).map(({ n }) => height(n.left) + height(n.right))),
    hints: [
      'Every path has one highest room. What is the longest path through a given room?',
      'The depth of its left side plus the depth of its right side.',
      'Compute depths once from the bottom up, and update the best at each room on the way.',
    ],
    approach:
      'While returning the depth of each subtree, also record left plus right. One traversal does both. Computing depths again for each room would be quadratic on thin trees.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Steady shelves',
    level: 'Easy',
    pattern: trees,
    say: 'A tree is steady when, at **every** node, the depths of the two sides differ by at most 1. Return whether the tree is steady.',
    limits: small,
    sig: 'isSteady(root: TreeNode) -> bool',
    samples: [[[[3, 9, 20, null, null, 15, 7]]], [[[1, 2, 2, 3, 3, null, null, 4, 4]]]],
    edges: [[[]], [[1, null, 2, null, 3]], [[1, 2, 2, 3, null, null, 3, 4, null, null, 4]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      const go = (n) => {
        if (!n) return 0;
        const l = go(n.left);
        if (l < 0) return -1;
        const r = go(n.right);
        return r < 0 || Math.abs(l - r) > 1 ? -1 : 1 + Math.max(l, r);
      };
      return go(build(t)) >= 0;
    },
    brute: (t) =>
      nodesOf(build(t)).every(({ n }) => Math.abs(height(n.left) - height(n.right)) < 2),
    hints: [
      'Checking only the root is not enough. How would you check them all cheaply?',
      'Depths come from the bottom up, so you can check each node as you compute its depth.',
      'Return the depth, or a marker such as −1 once something is unsteady, and pass the marker up.',
    ],
    approach:
      'One function returns either a depth or "already unsteady". That checks every node in a single walk.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Exact fuel route',
    level: 'Easy',
    pattern: trees,
    say: 'Each stop costs fuel, or gives some back if negative. Return whether some path from the root to a stop **with no children** uses exactly `fuel`.',
    limits: [...small, '−50,000,000 ≤ fuel ≤ 50,000,000'],
    sig: 'exactRoute(root: TreeNode, fuel: int) -> bool',
    samples: [
      [[[5, 4, 8, 11, null, 13, 4], 20], '5 + 4 + 11.'],
      [[[1, 2], 1], 'The root is not an end.'],
    ],
    edges: [
      [[], 0],
      [[0], 0],
      [[-2, null, -3], -5],
    ],
    random: (r, n) => [randomTree(r, n, -3, 3), r.int(-6, 6)],
    scale: (n) => [fullTree(n), -1],
    maxN: 50_000,
    solve: (t, k) => {
      const go = (n, left) =>
        Boolean(n) &&
        (!n.left && !n.right
          ? left === n.val
          : go(n.left, left - n.val) || go(n.right, left - n.val));
      return go(build(t), k);
    },
    brute: (t, k) => paths(build(t)).some((p) => sum(p) === k),
    hints: [
      'Rather than adding on the way down, what could you pass along?',
      'The fuel left. When do you check it?',
      'Only at a stop with no children, where what is left must equal its cost. An empty tree has no paths.',
    ],
    approach:
      'Subtract each stop from the remaining fuel and compare at the leaves. You cannot stop early when the fuel goes negative, because later stops can give fuel back.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Family photo by generation',
    level: 'Medium',
    pattern: trees,
    say: 'Return the values of a tree grouped by generation, from the top down, each group left to right.',
    limits: small,
    sig: 'byGeneration(root: TreeNode) -> int[][]',
    samples: [[[[3, 9, 20, null, null, 15, 7]]], [[[]]]],
    edges: [[[1]], [[1, null, 2]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      const out = [];
      let l = [build(t)].filter(Boolean);
      while (l.length) {
        out.push(l.map((n) => n.val));
        l = l.flatMap((n) => [n.left, n.right].filter(Boolean));
      }
      return out;
    },
    brute: (t) => levels(build(t)),
    hints: [
      'Depth first jumps between generations. What visits them in order?',
      'A queue. How do you know where one generation ends?',
      'Note the size of the queue before each round and take exactly that many.',
    ],
    approach:
      'Breadth-first search, handled in rounds. The queue length at the start of a round is the size of that generation.',
    cost: ['O(n)', 'O(width)'],
  }),
  problem({
    title: 'Snake through the generations',
    level: 'Medium',
    pattern: trees,
    say: 'Group the values by generation again, but read the first left to right, the second **right to left**, and keep alternating.',
    limits: small,
    sig: 'snakeOrder(root: TreeNode) -> int[][]',
    samples: [[[[3, 9, 20, null, null, 15, 7]]]],
    edges: [[[]], [[1]], [[1, 2, 3, 4, null, null, 5]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      const out = [];
      let l = [build(t)].filter(Boolean);
      while (l.length) {
        const v = l.map((n) => n.val);
        out.push(out.length % 2 ? v.reverse() : v);
        l = l.flatMap((n) => [n.left, n.right].filter(Boolean));
      }
      return out;
    },
    brute: (t) => levels(build(t)).map((l, i) => (i % 2 ? [...l].reverse() : l)),
    hints: [
      'Does the order in which you visit nodes have to change?',
      'No, only the order in which you write them down.',
      'Do an ordinary level-by-level walk and reverse every second group.',
    ],
    approach:
      'Keep the traversal simple and flip alternate rows as you save them. Changing the order of the queue itself is where most bugs come from.',
    cost: ['O(n)', 'O(width)'],
  }),
  problem({
    title: 'Branch inside a branch',
    level: 'Easy',
    pattern: trees,
    say: 'Return whether some node of `tree`, together with **everything** below it, is identical to `branch`.',
    limits: ['1 ≤ nodes in tree ≤ 2,000', '1 ≤ nodes in branch ≤ 1,000', '−1,000 ≤ value ≤ 1,000'],
    sig: 'hasBranch(tree: TreeNode, branch: TreeNode) -> bool',
    samples: [
      [
        [
          [3, 4, 5, 1, 2],
          [4, 1, 2],
        ],
      ],
      [
        [
          [3, 4, 5, 1, 2, null, null, null, null, 0],
          [4, 1, 2],
        ],
        'The 2 has something below it.',
      ],
    ],
    edges: [
      [[1], [1]],
      [[1], [2]],
      [[1, 1], [1]],
    ],
    random: (r, n) => {
      const t = randomTree(r, one(n), 0, 2);
      const all = nodesOf(build(t));
      return [
        t,
        r.int(0, 1) ? flat(all[r.int(0, all.length - 1)].n) : randomTree(r, r.int(1, 3), 0, 2),
      ];
    },
    scale: (n) => [new Array(n).fill(1), [...new Array(n >> 1).fill(1), 2]],
    maxN: 2000,
    solve: (a, b) => {
      const same = (x, y) =>
        !x || !y ? x === y : x.val === y.val && same(x.left, y.left) && same(x.right, y.right);
      const g = build(b);
      const go = (n) => Boolean(n) && (same(n, g) || go(n.left) || go(n.right));
      return go(build(a));
    },
    brute: (a, b) =>
      nodesOf(build(a)).some(({ n }) => JSON.stringify(flat(n)) === JSON.stringify(b)),
    hints: [
      'You may have already solved a smaller problem: are two trees identical?',
      'Where in the big tree could the match begin?',
      'At any node. Try the comparison at each one.',
    ],
    approach:
      'Run the "identical trees" check from every node. It usually fails fast. For a guaranteed linear time, write both trees as text with markers for empty spots and search one in the other.',
    cost: ['O(n · m)', 'O(height)'],
  }),
  problem({
    title: 'Closest shared manager, sorted',
    level: 'Medium',
    pattern: trees,
    say: 'Staff numbers form a binary **search** tree. Return the number of the lowest person who is above both `a` and `b`. A person counts as above themselves.',
    limits: [
      '1 ≤ number of nodes ≤ 50,000',
      'All values are different',
      '`a` and `b` are both in the tree',
    ],
    sig: 'sharedManagerSorted(root: TreeNode, a: int, b: int) -> int',
    samples: [[[[6, 2, 8, 0, 4, 7, 9], 2, 8]], [[[6, 2, 8, 0, 4], 2, 4]]],
    edges: [
      [[1], 1, 1],
      [[2, 1], 1, 2],
    ],
    random: (r, n) => {
      const t = ordered(randomTree(r, one(n)), () => r.int(1, 3));
      const v = t.filter((x) => x !== null);
      return [t, v[r.int(0, v.length - 1)], v[r.int(0, v.length - 1)]];
    },
    scale: (n) => [ordered(fullTree(n)), 1, 2],
    maxN: 50_000,
    growth: 0,
    solve: (t, a, b) => {
      let n = build(t);
      for (;;)
        if (a < n.val && b < n.val) n = n.left;
        else if (a > n.val && b > n.val) n = n.right;
        else return n.val;
    },
    brute: (t, a, b) =>
      nodesOf(build(t))
        .filter(({ n }) => {
          const v = inorder(n);
          return v.includes(a) && v.includes(b);
        })
        .sort((x, y) => y.depth - x.depth)[0].n.val,
    hints: [
      'At any person, the numbers tell you which side a and b are on.',
      'If both are on the same side, the answer is there too. What if they are not?',
      'The first person where they split, or who is one of them, is the answer.',
    ],
    approach:
      'Walk down from the root. While both numbers are on one side, follow it. The first split is the lowest shared manager. No recursion or extra memory is needed.',
    cost: ['O(height)', 'O(1)'],
  }),
  problem({
    title: 'Closest shared manager',
    level: 'Medium',
    pattern: trees,
    say: 'Now the staff tree has **no order**. Return the lowest person above both `a` and `b`, where a person counts as above themselves.',
    limits: [
      '1 ≤ number of nodes ≤ 50,000',
      'All values are different',
      '`a` and `b` are both in the tree',
    ],
    sig: 'sharedManager(root: TreeNode, a: int, b: int) -> int',
    samples: [[[[3, 5, 1, 6, 2, 0, 8], 5, 1]], [[[3, 5, 1, 6, 2, 0, 8], 5, 2]]],
    edges: [
      [[1], 1, 1],
      [[1, 2], 1, 2],
    ],
    random: (r, n) => {
      const t = distinct(r, one(n));
      const v = t.filter((x) => x !== null);
      return [t, v[r.int(0, v.length - 1)], v[r.int(0, v.length - 1)]];
    },
    scale: (n) => [seq(n, (i) => i), n - 1, n - 2],
    maxN: 50_000,
    solve: (t, a, b) => {
      const go = (n) => {
        if (!n || n.val === a || n.val === b) return n;
        const l = go(n.left);
        const r = go(n.right);
        return l && r ? n : (l ?? r);
      };
      return go(build(t)).val;
    },
    brute: (t, a, b) => {
      const root = build(t);
      const above = parents(root);
      const chain = (v) => {
        const out = [];
        for (let n = [...above.keys()].find((x) => x.val === v); n; n = above.get(n))
          out.push(n.val);
        return out;
      };
      const x = chain(a);
      return chain(b).find((v) => x.includes(v));
    },
    hints: [
      'Ask each side of a node: do you contain a or b?',
      'If both sides say yes, what does that make this node?',
      'Return the node when it is a, b or empty. If both sides return something, this is the answer. Otherwise pass up whichever side found one.',
    ],
    approach:
      'Each call reports what it found below. The first node hearing from both sides is the answer. If `a` is above `b`, the search stops at `a`, which is already correct.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Kth in the index',
    level: 'Medium',
    pattern: trees,
    say: 'Return the `k`-th smallest value in a binary search tree.',
    limits: ['1 ≤ k ≤ number of nodes ≤ 50,000', '0 ≤ value ≤ 1,000,000'],
    sig: 'kthInIndex(root: TreeNode, k: int) -> int',
    samples: [[[[5, 3, 6, 2, 4, null, null, 1], 3]]],
    edges: [
      [[1], 1],
      [[2, 1], 2],
      [[1, null, 2], 2],
    ],
    random: (r, n) => {
      const t = ordered(randomTree(r, one(n)), () => r.int(1, 3));
      return [t, r.int(1, t.filter((x) => x !== null).length)];
    },
    scale: (n) => [ordered(fullTree(n)), n >> 1],
    maxN: 50_000,
    solve: (t, k) => {
      const s = [];
      let n = build(t);
      for (;;) {
        while (n) {
          s.push(n);
          n = n.left;
        }
        n = s.pop();
        if (--k === 0) return n.val;
        n = n.right;
      }
    },
    brute: (t, k) => t.filter((x) => x !== null).sort(up)[k - 1],
    hints: [
      'Which way of walking a search tree gives sorted values?',
      'Left, node, right. Do you need to finish the walk?',
      'Count nodes as you visit them and stop at the k-th.',
    ],
    approach:
      'An in-order walk visits values in order, so stop at the k-th. If this is asked often on a changing tree, store the size of each subtree and walk straight down.',
    cost: ['O(height + k)', 'O(height)'],
  }),
  problem({
    title: 'Peaks on the way up',
    level: 'Medium',
    pattern: trees,
    say: 'A node is a peak if nothing on the path from the root to it has a **larger** value. Return the number of peaks.',
    limits: some,
    sig: 'countPeaks(root: TreeNode) -> int',
    samples: [[[[3, 1, 4, 3, null, 1, 5]], '3, 3, 4 and 5.']],
    edges: [[[1]], [[2, 2]], [[-1, -2]]],
    ...inTree,
    solve: (t) => {
      const go = (n, m) =>
        n
          ? (n.val >= m ? 1 : 0) + go(n.left, Math.max(m, n.val)) + go(n.right, Math.max(m, n.val))
          : 0;
      return go(build(t), -Infinity);
    },
    brute: (t) => {
      const root = build(t);
      const above = parents(root);
      return [...above.keys()].filter((n) => {
        for (let p = n; p; p = above.get(p)) if (p.val > n.val) return false;
        return true;
      }).length;
    },
    hints: [
      'What do you need to know about the path above a node?',
      'Only its largest value.',
      'Pass that maximum down, count the node if it is at least as large, and update the maximum for its children.',
    ],
    approach:
      'Information flows from the root down, so pass the largest value so far as an argument. The root is always a peak.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Richest path in the forest',
    level: 'Hard',
    pattern: trees,
    say: 'Each node of a tree holds coins, possibly negative. A path moves between neighbours and visits each node at most once. It can start and end anywhere but must have at least one node. Return the largest total.',
    limits: some,
    sig: 'richestPath(root: TreeNode) -> int',
    samples: [[[[-10, 9, 20, null, null, 15, 7]], '15 + 20 + 7.']],
    edges: [[[-3]], [[2, -1]], [[-2, -1]]],
    ...inTree,
    solve: (t) => {
      let best = -Infinity;
      const go = (n) => {
        if (!n) return 0;
        const l = Math.max(0, go(n.left));
        const r = Math.max(0, go(n.right));
        best = Math.max(best, n.val + l + r);
        return n.val + Math.max(l, r);
      };
      go(build(t));
      return best;
    },
    brute: (t) => {
      const above = parents(build(t));
      let best = -Infinity;
      const go = (n, from, s) => {
        s += n.val;
        best = Math.max(best, s);
        for (const m of [n.left, n.right, above.get(n)]) if (m && m !== from) go(m, n, s);
      };
      for (const n of above.keys()) go(n, null, 0);
      return best;
    },
    hints: [
      'Every path has a highest node. From there it can go down both sides.',
      'But what can a node offer to its parent? Can it still use both sides?',
      'It offers its value plus the better side, or nothing from a side that is negative. Record value + left + right as a candidate at each node.',
    ],
    approach:
      'Two different numbers matter at each node: the best path **through** it, which may use both sides, and the best path it can **pass up**, which uses one. Drop negative sides. Start the best below every possible value.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Rebuild the family tree',
    level: 'Medium',
    pattern: trees,
    say: 'You have two readings of the same tree. `first` lists each node before its children (node, left, right). `middle` lists each node between its sides (left, node, right). Rebuild the tree.',
    limits: ['1 ≤ number of nodes ≤ 20,000', 'All values are different'],
    sig: 'rebuildTree(first: int[], middle: int[]) -> TreeNode',
    samples: [
      [
        [
          [3, 9, 20, 15, 7],
          [9, 3, 15, 20, 7],
        ],
      ],
    ],
    edges: [
      [[1], [1]],
      [
        [1, 2],
        [2, 1],
      ],
      [
        [1, 2],
        [1, 2],
      ],
    ],
    random: (r, n) => {
      const root = build(distinct(r, one(n)));
      return [nodesOf(root).map((x) => x.n.val), inorder(root)];
    },
    scale: (n) => {
      const root = build(seq(n, (i) => i));
      return [nodesOf(root).map((x) => x.n.val), inorder(root)];
    },
    maxN: 20_000,
    solve: (p, m) => {
      const at = new Map(m.map((v, i) => [v, i]));
      let k = 0;
      const go = (l, h) => {
        if (l > h) return undefined;
        const n = { val: p[k++] };
        const i = at.get(n.val);
        n.left = go(l, i - 1);
        n.right = go(i + 1, h);
        return n;
      };
      return flat(go(0, m.length - 1));
    },
    brute: (p, m) => {
      const go = (a, b) => {
        if (!a.length) return undefined;
        const i = b.indexOf(a[0]);
        return {
          val: a[0],
          left: go(a.slice(1, i + 1), b.slice(0, i)),
          right: go(a.slice(i + 1), b.slice(i + 1)),
        };
      };
      return flat(go(p, m));
    },
    hints: [
      'Which value must be the root?',
      'The first in `first`. Find it in `middle`. What do the two sides of it tell you?',
      'They are the left and right subtrees. Recurse on ranges, and use a map from value to position so you never search.',
    ],
    approach:
      'The next value in `first` is always the root of the current part, and its position in `middle` splits that part. Passing index ranges instead of copies, with a lookup map, makes it linear.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Numbers along the branches',
    level: 'Medium',
    pattern: trees,
    say: 'Each node holds a digit. Reading from the root down to a node with no children spells a number. Return the sum of all these numbers.',
    limits: ['1 ≤ number of nodes ≤ 1,000', '0 ≤ digit ≤ 9', 'The answer fits in a 32-bit integer'],
    sig: 'branchNumbers(root: TreeNode) -> int',
    samples: [
      [[[1, 2, 3]], '12 + 13.'],
      [[[4, 9, 0, 5, 1]], '495 + 491 + 40.'],
    ],
    edges: [[[0]], [[0, 1]]],
    random: (r, n) => [randomTree(r, Math.min(one(n), 9), 0, 9)],
    scale: (n) => [new Array(Math.min(n, 63)).fill(1)],
    maxN: 1000,
    solve: (t) => {
      const go = (n, x) => {
        if (!n) return 0;
        const y = x * 10 + n.val;
        return n.left || n.right ? go(n.left, y) + go(n.right, y) : y;
      };
      return go(build(t), 0);
    },
    brute: (t) => sum(paths(build(t)).map((p) => Number(p.join('')))),
    hints: [
      'You are halfway down with 49 so far, and the next digit is 5. What now?',
      '49 × 10 + 5. When do you add it to the total?',
      'Only at nodes with no children. Pass the number so far down each side.',
    ],
    approach:
      'Carry the number built so far. Each step multiplies by ten and adds the digit, and leaves return the finished number.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Trails that add up',
    level: 'Medium',
    pattern: trees,
    say: 'A trail starts at any node and only goes **down**. It need not start at the root or end at a leaf. Return how many trails have a total of exactly `target`.',
    limits: [...small, '−1,000,000 ≤ target ≤ 1,000,000'],
    sig: 'countTrails(root: TreeNode, target: int) -> int',
    samples: [[[[10, 5, -3, 3, 2, null, 11], 8], '5 + 3 and −3 + 11.']],
    edges: [
      [[], 0],
      [[0], 0],
      [[1, -1], 0],
    ],
    random: (r, n) => [randomTree(r, n, -2, 3), r.int(-3, 5)],
    scale: (n) => [new Array(n).fill(1), 5],
    maxN: 50_000,
    solve: (t, k) => {
      const c = new Map([[0, 1]]);
      const go = (n, s) => {
        if (!n) return 0;
        s += n.val;
        let out = c.get(s - k) ?? 0;
        c.set(s, (c.get(s) ?? 0) + 1);
        out += go(n.left, s) + go(n.right, s);
        c.set(s, c.get(s) - 1);
        return out;
      };
      return go(build(t), 0);
    },
    brute: (t, k) => {
      const from = (n, s) =>
        n ? (s + n.val === k ? 1 : 0) + from(n.left, s + n.val) + from(n.right, s + n.val) : 0;
      return nodesOf(build(t)).reduce((a, { n }) => a + from(n, 0), 0);
    },
    hints: [
      'Starting a search at every node works but repeats sums. Have you seen this on a plain list?',
      'There, a stretch is the difference of two running totals. What are the running totals here?',
      "Those along the current path from the root. Keep their counts in a map, and remove a node's total when you leave it.",
    ],
    approach:
      'A trail ending here has total `target` when an earlier running total on this path equals `sum − target`. Undoing the count on the way back up keeps other branches out.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Widest generation',
    level: 'Medium',
    pattern: trees,
    say: 'The width of a generation is the distance from its leftmost to its rightmost node, **counting the empty places between them**. Return the largest width.',
    limits: [
      '1 ≤ number of nodes ≤ 3,000',
      '−1,000 ≤ value ≤ 1,000',
      'The answer fits in a 32-bit integer',
    ],
    sig: 'widestGeneration(root: TreeNode) -> int',
    samples: [[[[1, 3, 2, 5, 3, null, 9]], '5, 3, empty, 9.'], [[[1, 3, 2, 5]]]],
    edges: [[[1]], [[1, 2, 3, 4, null, null, 5]]],
    random: (r, n) => [randomTree(r, Math.min(one(n), 40))],
    scale: (n) => [fullTree(n)],
    maxN: 3000,
    solve: (t) => {
      let l = [[build(t), 0]];
      let best = 0;
      while (l.length) {
        const f = l[0][1];
        best = Math.max(best, l.at(-1)[1] - f + 1);
        l = l.flatMap(([n, i]) =>
          [
            [n.left, 2 * (i - f)],
            [n.right, 2 * (i - f) + 1],
          ].filter(([x]) => x),
        );
      }
      return best;
    },
    brute: (t) => {
      const at = {};
      const go = (n, d, i) => {
        if (!n) return;
        at[d] ??= [];
        at[d].push(i);
        go(n.left, d + 1, 2n * i);
        go(n.right, d + 1, 2n * i + 1n);
      };
      go(build(t), 0, 0n);
      return Math.max(
        ...Object.values(at).map(
          (v) => Math.max(...v.map(Number)) - Math.min(...v.map(Number)) + 1,
        ),
      );
    },
    hints: [
      'Give every place in the tree a number, even the empty ones.',
      'If a node is at place i, its children are at 2i and 2i + 1.',
      'In each generation, subtract the first place from the last. Restart from 0 each time so the numbers do not grow out of control.',
    ],
    approach:
      'Number the places as in a heap. The width is last minus first plus one. On a deep tree the numbers double at every level, so subtract the first place of the row before going down.',
    cost: ['O(n)', 'O(width)'],
  }),
  problem({
    title: 'No two neighbours, on a tree',
    level: 'Medium',
    pattern: trees,
    say: 'Lights hang on a binary tree, and light `i` has brightness `value`. You may not switch on two lights that are **directly connected**. Return the largest total brightness.',
    limits: ['1 ≤ number of nodes ≤ 50,000', '0 ≤ value ≤ 1,000'],
    sig: 'brightestTree(root: TreeNode) -> int',
    samples: [
      [[[3, 2, 3, null, 3, null, 1]], '3 + 3 + 1.'],
      [[[3, 4, 5, 1, 3, null, 1]], '4 + 5.'],
    ],
    edges: [[[1]], [[1, 5]], [[0]]],
    ...inTree,
    random: (r, n) => [randomTree(r, one(n), 0, 9)],
    solve: (t) => {
      const go = (n) => {
        if (!n) return [0, 0];
        const l = go(n.left);
        const r = go(n.right);
        return [n.val + l[1] + r[1], Math.max(...l) + Math.max(...r)];
      };
      return Math.max(...go(build(t)));
    },
    brute: (t) => {
      const go = (n, ok) =>
        n
          ? Math.max(
              go(n.left, true) + go(n.right, true),
              ok ? n.val + go(n.left, false) + go(n.right, false) : 0,
            )
          : 0;
      return go(build(t), true);
    },
    hints: [
      'For one light there are two cases. What does each mean for its children?',
      'On: both children are off. Off: each child does whatever is best for it.',
      'Return two numbers from every node: the best with it on and the best with it off.',
    ],
    approach:
      'Returning the pair (on, off) from each node removes all repeated work. The answer is the larger of the pair at the root.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Watch every room',
    level: 'Hard',
    pattern: trees,
    say: 'Rooms form a binary tree. A camera watches its own room, the room above and the rooms directly below. Return the fewest cameras that watch every room.',
    limits: some,
    sig: 'camerasNeeded(root: TreeNode) -> int',
    samples: [[[[0, 0, null, 0, 0]], 'One in the middle.']],
    edges: [[[0]], [[0, 0]], [[0, 0, null, 0, null, 0]]],
    ...inTree,
    solve: (t) => {
      let c = 0;
      const go = (n) => {
        if (!n) return 1;
        const l = go(n.left);
        const r = go(n.right);
        if (!l || !r) {
          c++;
          return 2;
        }
        return l === 2 || r === 2 ? 1 : 0;
      };
      if (!go(build(t))) c++;
      return c;
    },
    brute: (t) => {
      const above = parents(build(t));
      const all = [...above.keys()];
      let best = all.length;
      for (let m = 1; m < 2 ** all.length; m++) {
        const on = new Set(all.filter((_, i) => (m >> i) & 1));
        if (
          on.size < best &&
          all.every((n) => [n, n.left, n.right, above.get(n)].some((x) => on.has(x)))
        )
          best = on.size;
      }
      return best;
    },
    hints: [
      'Is it ever useful to put a camera in a room at the very bottom?',
      'The room above it watches more. So decide from the bottom up.',
      'Give each room a state: not watched, watched, or has a camera. If any child is not watched, this room needs a camera.',
    ],
    approach:
      'Work upward and place a camera only when a child would otherwise go unwatched. Treat empty places as watched. The root needs a final check, because nobody above can watch it.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Plant it in order',
    level: 'Medium',
    pattern: trees,
    say: 'Insert `value` into a binary search tree as a new node at the bottom, without moving any existing node. Return the tree.',
    limits: ['0 ≤ number of nodes ≤ 50,000', '`value` is not in the tree yet'],
    sig: 'plantValue(root: TreeNode, value: int) -> TreeNode',
    samples: [[[[4, 2, 7, 1, 3], 5]], [[[], 1]]],
    edges: [
      [[1], 2],
      [[2], 1],
    ],
    random: (r, n) => {
      const t = ordered(randomTree(r, n), () => 2);
      return [t, 2 * r.int(0, n + 1) + 1];
    },
    scale: (n) => [ordered(fullTree(n), () => 2), 3],
    maxN: 50_000,
    growth: 0,
    solve: (t, v) => {
      const root = build(t);
      if (!root) return [v];
      let n = root;
      for (;;) {
        const s = v < n.val ? 'left' : 'right';
        if (!n[s]) {
          n[s] = { val: v };
          return flat(root);
        }
        n = n[s];
      }
    },
    brute: (t, v) => {
      const go = (n) =>
        n
          ? {
              val: n.val,
              left: v < n.val ? go(n.left) : n.left,
              right: v < n.val ? n.right : go(n.right),
            }
          : { val: v };
      return flat(go(build(t)));
    },
    hints: [
      'Search for the value. Where does the search end?',
      'At an empty place. That is exactly where it belongs.',
      'Go left or right by comparing, and hang the new node on the first empty side.',
    ],
    approach:
      'There is only one empty place where the value keeps the order, and an ordinary search leads to it.',
    cost: ['O(height)', 'O(1)'],
  }),
  problem({
    title: 'Total in the price range',
    level: 'Easy',
    pattern: trees,
    say: 'Prices are stored in a binary search tree. Return the sum of all prices from `low` to `high`, both included.',
    limits: [
      '1 ≤ number of nodes ≤ 20,000',
      '1 ≤ price ≤ 100,000, all different',
      '1 ≤ low ≤ high ≤ 100,000',
    ],
    sig: 'rangeTotal(root: TreeNode, low: int, high: int) -> int',
    samples: [[[[10, 5, 15, 3, 7, null, 18], 7, 15], '7 + 10 + 15.']],
    edges: [
      [[1], 1, 1],
      [[5], 6, 9],
    ],
    random: (r, n) => {
      const l = r.int(1, 12);
      return [ordered(randomTree(r, one(n)), () => r.int(1, 3)), l, l + r.int(0, 10)];
    },
    scale: (n) => [ordered(fullTree(n)), n >> 2, n >> 1],
    maxN: 20_000,
    solve: (t, l, h) => {
      const go = (n) =>
        n
          ? (n.val > l ? go(n.left) : 0) +
            (n.val >= l && n.val <= h ? n.val : 0) +
            (n.val < h ? go(n.right) : 0)
          : 0;
      return go(build(t));
    },
    brute: (t, l, h) => sum(t.filter((x) => x !== null && x >= l && x <= h)),
    hints: [
      'Visiting every node ignores the order. When can you skip a side?',
      'If a price is below `low`, everything on its left is too.',
      'Go left only when the price is above `low`, and right only when it is below `high`.',
    ],
    approach:
      'The order lets you cut whole branches that lie outside the range, so you only visit nodes in the range and those along its edges.',
    cost: ['O(height + matches)', 'O(height)'],
  }),
  problem({
    title: 'Tallest of each generation',
    level: 'Medium',
    pattern: trees,
    say: 'Return the largest value in each generation of a tree, from the top down.',
    limits: small,
    sig: 'tallestEach(root: TreeNode) -> int[]',
    samples: [[[[1, 3, 2, 5, 3, null, 9]]]],
    edges: [[[]], [[-5]], [[1, -2, -3]]],
    ...inTree,
    random: (r, n) => [randomTree(r, n)],
    solve: (t) => {
      const out = [];
      const go = (n, d) => {
        if (!n) return;
        out[d] = Math.max(out[d] ?? -Infinity, n.val);
        go(n.left, d + 1);
        go(n.right, d + 1);
      };
      go(build(t), 0);
      return out;
    },
    brute: (t) => levels(build(t)).map((l) => Math.max(...l)),
    hints: [
      'A level-by-level walk does it. Could a depth-first one?',
      'It needs to know which generation it is in.',
      'Pass the depth down and keep the best value for each depth.',
    ],
    approach:
      'Depth-first with a depth argument updates one slot for each generation. Do not start those slots at 0, because values can be negative.',
    cost: ['O(n)', 'O(height)'],
  }),
  problem({
    title: 'Search box counter',
    level: 'Medium',
    pattern: tries,
    say: 'For each text in `typed`, return how many of the `searches` **start with** it. Repeated searches count each time.',
    limits: [
      '1 ≤ searches.length, typed.length ≤ 20,000',
      '1 ≤ length of each text ≤ 20',
      'Lowercase English letters only',
    ],
    sig: 'prefixCounts(searches: string[], typed: string[]) -> int[]',
    samples: [
      [
        [
          ['car', 'cart', 'dog', 'car'],
          ['ca', 'cart', 'x'],
        ],
      ],
    ],
    edges: [
      [['a'], ['a']],
      [['a'], ['ab']],
    ],
    random: (r, n) => [
      seq(one(n), () => r.text(r.int(1, 4), 'ab')),
      seq(one(n), () => r.text(r.int(1, 3), 'ab')),
    ],
    scale: (n) => [
      seq(n, (i) => letters[i % 26] + letters[(i >> 3) % 26] + letters[(i >> 6) % 26]),
      seq(n, (i) => letters[i % 26] + letters[(i >> 4) % 26]),
    ],
    maxN: 20_000,
    solve: (a, q) => {
      const t = makeTrie(a);
      return q.map((w) => {
        let x = t;
        for (const c of w) {
          x = x[c];
          if (!x) return 0;
        }
        return x.count;
      });
    },
    brute: (a, q) => q.map((w) => a.filter((s) => s.startsWith(w)).length),
    hints: [
      'Many searches share their first letters. How could you store those once?',
      'As a tree where each step is a letter.',
      'While adding a word, add one to a counter at every step. A query walks down and reads the counter.',
    ],
    approach:
      'This is a trie with counters. Building it costs the total number of letters, and each query costs only its own length, whatever the number of searches.',
    cost: ['O(total letters)', 'O(total letters)'],
  }),
  problem({
    title: 'Shorten to the root word',
    level: 'Medium',
    pattern: tries,
    say: 'Replace every word of `sentence` with the **shortest** entry in `roots` that it starts with. Words with no such root stay the same.',
    limits: [
      '1 ≤ roots.length ≤ 1,000',
      '1 ≤ length of a root ≤ 100',
      '1 ≤ sentence.length ≤ 100,000',
      'Lowercase letters, with single spaces between words',
    ],
    sig: 'toRoots(roots: string[], sentence: string) -> string',
    samples: [[[['cat', 'bat', 'rat'], 'the cattle was rattled by the battery']]],
    edges: [
      [['a'], 'a'],
      [['ab', 'a'], 'abc b'],
    ],
    random: (r, n) => [
      seq(r.int(1, 4), () => r.text(r.int(1, 3), 'ab')),
      seq(one(n), () => r.text(r.int(1, 5), 'ab')).join(' '),
    ],
    scale: (n) => [
      seq(200, (i) => `x${letters[i % 26]}${letters[(i >> 3) % 26]}`),
      seq(Math.floor(n / 6), (i) => `x${letters[i % 26]}abc`).join(' ') || 'x',
    ],
    maxN: 100_000,
    solve: (roots, s) => {
      const t = makeTrie(roots);
      return s
        .split(' ')
        .map((w) => {
          let x = t;
          for (let i = 0; i < w.length; i++) {
            x = x[w[i]];
            if (!x) break;
            if (x.end) return w.slice(0, i + 1);
          }
          return w;
        })
        .join(' ');
    },
    brute: (roots, s) =>
      s
        .split(' ')
        .map(
          (w) => roots.filter((r) => w.startsWith(r)).sort((a, b) => a.length - b.length)[0] ?? w,
        )
        .join(' '),
    hints: [
      'Testing every root on every word repeats the same letters.',
      'Store the roots in a letter tree. How do you find the shortest match?',
      'Walk down with the word. The first point where a root ends is the shortest one.',
    ],
    approach:
      'In a trie of roots, following a word down meets shorter roots before longer ones, so stop at the first one that ends.',
    cost: ['O(total letters)', 'O(root letters)'],
  }),
  problem({
    title: 'Suggest as you type',
    level: 'Medium',
    pattern: tries,
    say: 'After each letter of `query` is typed, a shop suggests up to three products that start with what has been typed so far, in alphabetical order.\n\nReturn, for each letter typed, the positions of those products in the **sorted** product list. All products are different.',
    limits: [
      '1 ≤ products.length ≤ 10,000',
      '1 ≤ products[i].length ≤ 30',
      '1 ≤ query.length ≤ 1,000',
      'Lowercase English letters only',
    ],
    sig: 'suggest(products: string[], query: string) -> int[][]',
    samples: [
      [
        [['mobile', 'mouse', 'monitor', 'mousepad'], 'mou'],
        'Sorted: mobile, monitor, mouse, mousepad.',
      ],
    ],
    edges: [
      [['a'], 'b'],
      [['ab', 'a'], 'ab'],
    ],
    random: (r, n) => [
      [...new Set(seq(one(n), () => r.text(r.int(1, 4), 'ab')))],
      r.text(r.int(1, 5), 'ab'),
    ],
    scale: (n) => [
      seq(
        n,
        (i) =>
          `a${letters[i % 26]}${letters[Math.floor(i / 26) % 26]}${letters[Math.floor(i / 676) % 26]}`,
      ),
      'aab',
    ],
    maxN: 10_000,
    solve: (p, q) => {
      p.sort();
      let lo = 0;
      let hi = p.length;
      return [...q].map((c, i) => {
        while (lo < hi && !(p[lo][i] >= c)) lo++;
        while (hi > lo && p[hi - 1][i] > c) hi--;
        return seq(Math.min(3, hi - lo), (k) => lo + k);
      });
    },
    brute: (p, q) => {
      const s = [...p].sort();
      return [...q].map((_, i) =>
        s.flatMap((w, k) => (w.startsWith(q.slice(0, i + 1)) ? [k] : [])).slice(0, 3),
      );
    },
    hints: [
      'After sorting, where are all the products that share a start?',
      'Side by side. What happens to that block when another letter is typed?',
      'It only shrinks. Move its two ends inward, and take the first three.',
    ],
    approach:
      'Matching products form one block in the sorted list, and each letter narrows it from both ends. A trie that stores three suggestions per step answers even faster but uses more memory.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'Smudged dictionary',
    level: 'Medium',
    pattern: tries,
    say: 'Some letters in each lookup are smudged and shown as `.`, which can be any letter. For each lookup return `1` if a dictionary word matches it completely, else `0`.',
    limits: [
      '1 ≤ words.length, lookups.length ≤ 5,000',
      '1 ≤ length of each ≤ 20',
      'At most 2 smudges in each lookup',
    ],
    sig: 'smudgedLookup(words: string[], lookups: string[]) -> int[]',
    samples: [
      [
        [
          ['bad', 'dad', 'mad'],
          ['pad', '.ad', 'b..', 'ba'],
        ],
      ],
    ],
    edges: [
      [['a'], ['.']],
      [['a'], ['..']],
    ],
    random: (r, n) => [
      seq(one(n), () => r.text(r.int(1, 3), 'abc')),
      seq(one(n), () => {
        const w = [...r.text(r.int(1, 3), 'abc')];
        for (let i = 0; i < 2; i++) if (r.int(0, 1)) w[r.int(0, w.length - 1)] = '.';
        return w.join('');
      }),
    ],
    scale: (n) => [
      seq(
        n,
        (i) =>
          letters[i % 26] + letters[Math.floor(i / 26) % 26] + letters[Math.floor(i / 676) % 26],
      ),
      seq(n, (i) => `${letters[i % 26]}.${letters[(i >> 2) % 26]}`),
    ],
    maxN: 5000,
    solve: (w, q) => {
      const t = makeTrie(w);
      const go = (x, s, i) => {
        if (i === s.length) return Boolean(x.end);
        if (s[i] !== '.') return Boolean(x[s[i]]) && go(x[s[i]], s, i + 1);
        for (const c of letters) if (x[c] && go(x[c], s, i + 1)) return true;
        return false;
      };
      return q.map((s) => (go(t, s, 0) ? 1 : 0));
    },
    brute: (w, q) =>
      q.map((s) =>
        w.some((x) => x.length === s.length && [...s].every((c, i) => c === '.' || c === x[i]))
          ? 1
          : 0,
      ),
    hints: [
      'Without smudges, a letter tree gives you the answer in one walk. What does a smudge change?',
      'You no longer know which branch to take.',
      'Try every branch at a smudge and carry on from each. A word must also end where the lookup ends.',
    ],
    approach:
      'Search a trie depth-first. A known letter follows one branch, and a smudge tries them all. Limiting the smudges keeps this small.',
    cost: ['O(26² · length) per lookup', 'O(total letters)'],
  }),
  problem({
    title: 'Loudest XOR',
    level: 'Medium',
    pattern: tries,
    say: 'Return the largest value of `a XOR b` over any two numbers in the list. A number may be paired with itself, giving 0.',
    limits: ['1 ≤ numbers.length ≤ 50,000', '0 ≤ numbers[i] ≤ 1,000,000,000'],
    sig: 'largestXor(numbers: int[]) -> int',
    samples: [[[[3, 10, 5, 25, 2, 8]], '5 XOR 25 = 28.']],
    edges: [[[0]], [[7, 7]], [[1, 2]]],
    random: (r, n) => [r.ints(one(n), 0, 60)],
    scale: (n) => [seq(n, (i) => noise(i * 101, 1_000_000_000))],
    maxN: 50_000,
    solve: (a) => {
      let best = 0;
      for (let b = 29; b >= 0; b--) {
        const s = new Set(a.map((x) => x >> b));
        const want = (best << 1) | 1;
        best <<= 1;
        for (const p of s)
          if (s.has(p ^ want)) {
            best = want;
            break;
          }
      }
      return best;
    },
    brute: (a) => Math.max(...a.flatMap((x) => a.map((y) => x ^ y))),
    hints: [
      'Which bit of the answer matters most?',
      'The highest. It is worth more than all lower bits together, so decide bits from the top.',
      'For each number, look for one with the opposite bit at each step. A binary trie or a set of prefixes makes that quick.',
    ],
    approach:
      'Build the answer from the highest bit. Assume the next bit is 1 and check whether two prefixes XOR to it, using `p ^ want` as a lookup. If none do, that bit is 0.',
    cost: ['O(30 · n)', 'O(n)'],
  }),
];
