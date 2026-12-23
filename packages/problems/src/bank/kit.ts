import type { Rng } from '../rng.ts';

/** Small helpers shared by the problem files. */
export const seq = <T>(n: number, f: (i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => f(i));
export const one = (n: number) => Math.max(1, n);
export const two = (n: number) => Math.max(2, n);
/** Looks random, but is the same every time. */
export const noise = (i: number, m: number) => (i * 7919 + 104_729) % m;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const up = (a: number, b: number) => a - b;
export const letters = 'abcdefghijklmnopqrstuvwxyz';

/** Every subset, for slow and obvious solutions. */
export const subsets = <T>(a: T[]): T[][] =>
  seq(2 ** a.length, (m) => a.filter((_, i) => (m >> i) & 1));
export function perms<T>(a: T[]): T[][] {
  if (a.length < 2) return [a];
  return a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}
/** Every start and end (exclusive) of a non-empty stretch. */
export function spans(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j <= n; j++) out.push([i, j]);
  return out;
}
/** Compares lists of numbers the way a dictionary would. */
export function byList(a: number[], b: number[]) {
  for (let i = 0; i < Math.min(a.length, b.length); i++)
    if (a[i] !== b[i]) return (a[i] as number) - (b[i] as number);
  return a.length - b.length;
}
export const grid = (r: Rng, rows: number, cols: number, lo: number, hi: number) =>
  seq(rows, () => r.ints(cols, lo, hi));

export type Tree = (number | null)[];
export interface Node {
  val: number;
  left?: Node;
  right?: Node;
}

/** Level-order array with nulls, trailing nulls removed. */
export function randomTree(r: Rng, size: number, lo = -9, hi = 9): Tree {
  if (size === 0) return [];
  const out: Tree = [r.int(lo, hi)];
  let open = 2;
  let made = 1;
  while (open > 0 && made < size) {
    open--;
    if (r.int(0, 3)) {
      out.push(r.int(lo, hi));
      made++;
      open += 2;
    } else out.push(null);
  }
  while (out.at(-1) === null) out.pop();
  return out;
}

export function build(a: Tree): Node | undefined {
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

export function flat(root: Node | undefined): Tree {
  const out: Tree = [];
  const queue: (Node | undefined)[] = [root];
  for (let head = 0; head < queue.length; head++) {
    const x = queue[head];
    out.push(x ? x.val : null);
    if (x) queue.push(x.left, x.right);
  }
  while (out.at(-1) === null) out.pop();
  return out;
}

/** The same shape with values that make it a search tree. */
export function ordered(t: Tree, step: () => number = () => 1): Tree {
  const root = build(t);
  let next = 0;
  const walk = (x?: Node) => {
    if (!x) return;
    walk(x.left);
    next += step();
    x.val = next;
    walk(x.right);
  };
  walk(root);
  return flat(root);
}
export const fullTree = (n: number): Tree => seq(n, (i) => i % 1000);
export const inorder = (n?: Node): number[] =>
  n ? [...inorder(n.left), n.val, ...inorder(n.right)] : [];
/** Every node with its depth, parents first. */
export function nodesOf(root?: Node, depth = 0): { n: Node; depth: number }[] {
  return root
    ? [{ n: root, depth }, ...nodesOf(root.left, depth + 1), ...nodesOf(root.right, depth + 1)]
    : [];
}

/** A binary heap, smallest first by `less`. */
export class Heap<T> {
  readonly items: T[] = [];
  private readonly less: (a: T, b: T) => boolean;
  constructor(less: (a: T, b: T) => boolean) {
    this.less = less;
  }
  get size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(x: T) {
    const a = this.items;
    let i = a.push(x) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i] as T, a[p] as T)) break;
      [a[i], a[p]] = [a[p] as T, a[i] as T];
      i = p;
    }
  }
  pop(): T | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length && last !== undefined) {
      a[0] = last;
      for (let i = 0; ; ) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && this.less(a[c + 1] as T, a[c] as T)) c++;
        if (!this.less(a[c] as T, a[i] as T)) break;
        [a[i], a[c]] = [a[c] as T, a[i] as T];
        i = c;
      }
    }
    return top;
  }
}
