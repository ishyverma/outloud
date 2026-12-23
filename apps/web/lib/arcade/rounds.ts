import { Rng } from '@outloud/problems/shared';
import { BUGS, type Bug, COSTS, type Cost, PAIRS, PROGRAMS, type Program, SNIPPETS } from './bank';

export const KINDS = ['match', 'bug', 'order', 'find', 'stack', 'walk', 'race'] as const;
export type Kind = (typeof KINDS)[number];
export type GameId = Kind | 'mix';

export const GAMES: Record<GameId, { name: string; about: string; count: number }> = {
  mix: { name: 'Daily mix', about: 'Eight quick ones, a bit of everything.', count: 8 },
  match: { name: 'Match up', about: 'Pair each clue with what solves it.', count: 3 },
  bug: { name: 'Bug hunt', about: 'One line is wrong. Tap it.', count: 5 },
  order: { name: 'Line up', about: 'Put the program back together.', count: 4 },
  find: { name: 'Hidden number', about: 'Find it in four flips. Not by luck.', count: 4 },
  stack: { name: 'Stack tower', about: 'Push it, pop it, or call it broken.', count: 4 },
  walk: { name: 'Tree walk', about: 'Visit every node in the right order.', count: 5 },
  race: { name: 'Big O race', about: 'Which speed does this code run at?', count: 6 },
};
export const isGame = (id: string): id is GameId => id in GAMES;

export type Pair = [cue: string, answer: string];
export interface Node {
  id: string;
  /** Column and level, for drawing. */
  x: number;
  y: number;
  left?: string;
  right?: string;
}
export type Walk = 'level' | 'pre' | 'in';
export type Move = 'push' | 'pop' | 'broken';

export type Round = { key: string; why: string } & (
  | { kind: 'match'; ask: string; cues: string[]; answers: string[]; pairs: Pair[] }
  | { kind: 'bug'; bug: Bug }
  | { kind: 'order'; program: Program; tiles: number[] }
  | { kind: 'find'; cards: number[]; target: number; flips: number }
  | { kind: 'stack'; text: string[]; moves: Move[] }
  | { kind: 'walk'; how: Walk; nodes: Node[]; order: string[] }
  | { kind: 'race'; code: string; options: Cost[]; answer: Cost }
);

const MATE: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const CLOSE: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

/** What a stack does with each bracket, up to the first one that doesn't fit. */
export function movesFor(text: string[]): Move[] {
  const stack: string[] = [];
  const out: Move[] = [];
  for (const c of text) {
    if (c in CLOSE) {
      stack.push(c);
      out.push('push');
    } else if (stack.at(-1) === MATE[c]) {
      stack.pop();
      out.push('pop');
    } else {
      out.push('broken');
      break;
    }
  }
  return out;
}

function brackets(rng: Rng): string[] {
  for (;;) {
    const open: string[] = [];
    const text: string[] = [];
    let left = 4;
    let deepest = 0;
    while (left || open.length) {
      if (left && (!open.length || rng.next() < 0.55)) {
        const c = '([{'[rng.int(0, 2)] as string;
        open.push(c);
        text.push(c);
        left--;
      } else text.push(CLOSE[open.pop() as string] as string);
      deepest = Math.max(deepest, open.length);
    }
    if (deepest < 2) continue;
    if (rng.next() < 0.45) {
      // Break one closing bracket in the second half, and stop there.
      const closing = text.flatMap((c, i) => (c in MATE && i >= 3 ? [i] : []));
      const at = closing[rng.int(0, closing.length - 1)] as number;
      const other = [')', ']', '}'].filter((c) => c !== text[at]);
      text[at] = other[rng.int(0, 1)] as string;
      text.length = at + 1;
    }
    return text;
  }
}

/** A tree of seven or so nodes that is never just a line. */
function tree(rng: Rng): Node[] {
  const letters = rng.shuffle([...'ABCDEFGH']).slice(0, rng.int(6, 7));
  const nodes: Node[] = [{ id: letters[0] as string, x: 0, y: 0 }];
  for (const id of letters.slice(1)) {
    const open = nodes.filter((n) => n.y < 3 && (!n.left || !n.right));
    // The shallow ones first, so the tree stays broad enough to read.
    const lowest = Math.min(...open.map((n) => n.y));
    const near = open.filter((n) => n.y <= lowest + 1);
    const parent = near[rng.int(0, near.length - 1)] as Node;
    const side = !parent.left && (parent.right || rng.next() < 0.5) ? 'left' : 'right';
    parent[side] = id;
    nodes.push({ id, x: 0, y: parent.y + 1 });
  }
  walk(nodes, 'in').forEach((id, x) => {
    (nodes.find((n) => n.id === id) as Node).x = x;
  });
  return nodes;
}

export function walk(nodes: Node[], how: Walk): string[] {
  const of = (id?: string) => nodes.find((n) => n.id === id);
  if (how === 'level') return [...nodes].sort((a, b) => a.y - b.y || a.x - b.x).map((n) => n.id);
  const go = (n?: Node): string[] => {
    if (!n) return [];
    const [l, r] = [go(of(n.left)), go(of(n.right))];
    return how === 'pre' ? [n.id, ...l, ...r] : [...l, n.id, ...r];
  };
  return go(nodes[0]);
}

const WALKS: Record<Walk, string> = {
  level: 'Breadth first finishes a whole level before it goes deeper. A queue does that for you.',
  pre: 'Depth first goes down as far as it can, then backs up. A stack, or recursion, does that.',
  in: 'In order means the left side, then the node, then the right side. In a search tree that comes out sorted.',
};

function make(kind: Kind, rng: Rng, n: number, used: Set<string>): Round {
  /** Something that hasn't come up yet in this game. */
  const fresh = <T>(list: T[], key: (t: T) => string): T => {
    const open = list.filter((t) => !used.has(`${kind}:${key(t)}`));
    const pick = rng.shuffle([...(open.length ? open : list)])[0] as T;
    used.add(`${kind}:${key(pick)}`);
    return pick;
  };
  const key = `${kind}-${n}`;
  if (kind === 'match') {
    const set = fresh(PAIRS, (p) => p.ask);
    const pairs = rng.shuffle([...set.pairs]).slice(0, 5);
    return {
      key,
      kind,
      why: set.why,
      ask: set.ask,
      pairs,
      cues: rng.shuffle(pairs.map((p) => p[0])),
      answers: rng.shuffle(pairs.map((p) => p[1])),
    };
  }
  if (kind === 'bug') {
    const bug = fresh(BUGS, (b) => b.id);
    return { key, kind, bug, why: bug.why };
  }
  if (kind === 'order') {
    const program = fresh(PROGRAMS, (p) => p.id);
    const right = program.lines.map((_, i) => i);
    let tiles = rng.shuffle([...right]);
    while (tiles.every((t, i) => t === i)) tiles = rng.shuffle([...right]);
    return { key, kind, program, tiles, why: program.why };
  }
  if (kind === 'find') {
    let at = rng.int(2, 9);
    const cards = Array.from({ length: 15 }, () => {
      at += rng.int(1, 9);
      return at;
    });
    // Never the first card a careful player turns over.
    const spot = rng.shuffle(cards.map((_, i) => i).filter((i) => i !== 7))[0] as number;
    return {
      key,
      kind,
      cards,
      target: cards[spot] as number,
      flips: 4,
      why: 'Turn over the middle card and half of them are out. 15, 7, 3, 1: four flips always do it.',
    };
  }
  if (kind === 'stack') {
    const text = brackets(rng);
    const moves = movesFor(text);
    return {
      key,
      kind,
      text,
      moves,
      why:
        moves.at(-1) === 'broken'
          ? 'A closing bracket has to fit the one on top. If it doesn\u2019t, the whole thing is broken.'
          : 'The last one opened is the first one closed. That is all a stack is.',
    };
  }
  if (kind === 'walk') {
    const how = (['level', 'pre', 'in'] as const)[(n + rng.int(0, 1)) % 3] as Walk;
    const nodes = tree(rng);
    return { key, kind, how, nodes, order: walk(nodes, how), why: WALKS[how] };
  }
  const s = fresh(SNIPPETS, (x) => x.code);
  const others = rng.shuffle(COSTS.filter((c) => c !== s.cost)).slice(0, 3);
  return {
    key,
    kind,
    code: s.code,
    answer: s.cost,
    // From fastest to slowest, so the answers read like a scale.
    options: COSTS.filter((c) => c === s.cost || others.includes(c)),
    why: s.why,
  };
}

/** The rounds of one game. The same seed always gives the same game. */
export function roundsFor(game: GameId, seed: number): Round[] {
  const rng = new Rng(seed);
  const { count } = GAMES[game];
  const used = new Set<string>();
  if (game !== 'mix') return Array.from({ length: count }, (_, n) => make(game, rng, n, used));
  // Every kind once and one more, starting with something easy to get into.
  const rest = rng.shuffle(KINDS.filter((k) => k !== 'match'));
  const extra = rng.shuffle([...KINDS].filter((k) => k !== 'match' && k !== rest.at(-1)))[0];
  return ['match' as const, ...rest, extra as Kind].map((k, n) => make(k, rng, n, used));
}
