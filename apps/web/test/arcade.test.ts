import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUGS, PAIRS, PROGRAMS } from '../lib/arcade/bank';
import { allDone, chestsIn, type Played, questsOn } from '../lib/arcade/quests';
import { GAMES, type GameId, movesFor, roundsFor, walk } from '../lib/arcade/rounds';

/** Calls and what they should return. Lists stand for linked lists, nested lists for trees. */
const CASES: Record<string, [args: string, want: string][]> = {
  find: [
    ['[1, 4, 6, 9], 9', '3'],
    ['[1, 4, 6, 9], 1', '0'],
    ['[5], 5', '0'],
    ['[2, 3], 7', '-1'],
    ['[], 1', '-1'],
  ],
  biggest: [
    ['[-5, -2, -9]', '-2'],
    ['[3, 8, 1]', '8'],
    ['[4]', '4'],
  ],
  pair: [
    ['[4, 9, 2, 7], 11', '[1, 2]'],
    ['[3, 3], 6', '[0, 1]'],
    ['[1, 2], 9', '[]'],
  ],
  longest: [
    ['"abcab"', '3'],
    ['"aa"', '1'],
    ['"abba"', '2'],
    ['""', '0'],
  ],
  balanced: [
    ['"(()"', 'False'],
    ['"()()"', 'True'],
    ['")("', 'False'],
  ],
  coins: [
    ['[1, 5, 7], 10', '2'],
    ['[2], 3', '-1'],
    ['[2], 0', '0'],
  ],
  steps: [
    ['{1: [2, 3], 2: [4], 3: [5], 4: [5], 5: []}, 1, 5', '2'],
    ['{1: [2, 3], 2: [5], 3: [4], 4: [5], 5: []}, 1, 5', '2'],
    ['{1: [], 2: []}, 1, 2', '-1'],
  ],
  depth: [
    ['tree([1, [2, None, [3]], [4]])', '3'],
    ['tree([1, [2]])', '2'],
    ['None', '0'],
  ],
  merge: [
    ['[[1, 9], [2, 4], [8, 12]]', '[[1, 12]]'],
    ['[[5, 6], [1, 2]]', '[[1, 2], [5, 6]]'],
    ['[[1, 9], [2, 4]]', '[[1, 9]]'],
  ],
  close: [
    ['[1, 3, 4, 8], 11', '[1, 3]'],
    ['[1, 2, 9], 3', '[0, 1]'],
    ['[1, 2], 9', '[]'],
  ],
  reverse: [
    ['chain([1, 2, 3])', '[3, 2, 1]'],
    ['chain([1])', '[1]'],
    ['None', '[]'],
  ],
  counts: [['"abca"', '{"a": 2, "b": 1, "c": 1}']],
  twice: [
    ['[1, 2, 1]', 'True'],
    ['[1, 2, 3]', 'False'],
    ['[7]', 'False'],
  ],
  mirror: [
    ['"abba"', 'True'],
    ['"abbc"', 'False'],
    ['"abcda"', 'False'],
    ['"a"', 'True'],
  ],
  window: [
    ['[1, 5, 2, 8, 1], 2', '10'],
    ['[9, 1, 1], 2', '10'],
    ['[1, 2, 9], 1', '9'],
  ],
  stairs: [
    ['1', '1'],
    ['2', '2'],
    ['5', '8'],
  ],
};

/** Runs programs in Python, each with a limit on steps, and says which pass every case. */
function passes(programs: { name: string; code: string }[]): boolean[] {
  const script = `
import sys, json
from collections import deque
class Node:
    def __init__(self, val, next=None, left=None, right=None):
        self.val, self.next, self.left, self.right = val, next, left, right
def chain(values):
    head = None
    for v in reversed(values): head = Node(v, head)
    return head
def tree(t):
    if not t: return None
    return Node(t[0], None, tree(t[1]) if len(t) > 1 else None, tree(t[2]) if len(t) > 2 else None)
def flat(node):
    out = []
    while node and len(out) < 50: out.append(node.val); node = node.next
    return out
class Slow(Exception): pass
def works(p):
    try:
        for args, want in cases[p["name"]]:
            left = [3000]
            def limit(frame, event, arg):
                left[0] -= 1
                if left[0] < 0: raise Slow()
                return limit
            env = {"deque": deque, "chain": chain, "tree": tree}
            exec(compile(p["code"], "p", "exec"), env)
            sys.settrace(limit)
            try: got = eval(f'{p["name"]}({args})', env)
            finally: sys.settrace(None)
            if p["name"] == "reverse": got = flat(got)
            if got != eval(want): return False
        return True
    except Exception: return False
data = json.load(open(sys.argv[1]))
cases = data["cases"]
print(json.dumps([works(p) for p in data["programs"]]))`;
  // Handed over as a file. Through a pipe, Python sometimes waited forever for its end.
  const dir = mkdtempSync(path.join(tmpdir(), 'arcade-'));
  try {
    const file = path.join(dir, 'programs.json');
    writeFileSync(file, JSON.stringify({ cases: CASES, programs }));
    const out = execFileSync('python3', ['-c', script, file], {
      stdio: ['ignore', 'pipe', 'inherit'],
      timeout: 60_000,
      maxBuffer: 1e8,
    });
    return JSON.parse(out.toString());
  } finally {
    rmSync(dir, { recursive: true });
  }
}

function* orders(n: number, used: number[] = []): Generator<number[]> {
  if (used.length === n) yield used;
  else for (let i = 0; i < n; i++) if (!used.includes(i)) yield* orders(n, [...used, i]);
}

describe('the little games', () => {
  it('has bugs that are really bugs, and fixes that really fix them', () => {
    const broken = BUGS.map((b) => ({ name: b.id, code: b.lines.join('\n') }));
    const fixed = BUGS.map((b) => ({
      name: b.id,
      code: b.lines.map((l, i) => (i === b.bug ? b.fix : l)).join('\n'),
    }));
    expect(BUGS.filter((_, i) => passes(broken)[i]).map((b) => b.id)).toEqual([]);
    expect(BUGS.filter((_, i) => !passes(fixed)[i]).map((b) => b.id)).toEqual([]);
  }, 60_000);

  it('has programs with exactly one order that works', () => {
    for (const p of PROGRAMS) {
      const all = [...orders(p.lines.length)];
      const ok = passes(
        all.map((o) => ({
          name: p.id,
          code: [p.head, ...o.map((i) => p.lines[i])].join('\n'),
        })),
      );
      expect(
        all.filter((_, i) => ok[i]),
        p.id,
      ).toEqual([p.lines.map((_, i) => i)]);
    }
  }, 120_000);

  it('never offers two answers that could both match', () => {
    for (const set of PAIRS) {
      expect(new Set(set.pairs.map((p) => p[0])).size).toBe(set.pairs.length);
      expect(new Set(set.pairs.map((p) => p[1])).size).toBe(set.pairs.length);
    }
  });

  it('builds whole games that can be won, and the same one from the same seed', () => {
    for (const game of Object.keys(GAMES) as GameId[])
      for (let seed = 0; seed < 300; seed++) {
        const rounds = roundsFor(game, seed);
        expect(rounds).toHaveLength(GAMES[game].count);
        expect(new Set(rounds.map((r) => r.key)).size).toBe(rounds.length);
        for (const r of rounds) {
          if (r.kind === 'find') {
            expect(new Set(r.cards).size).toBe(15);
            // A careful player always finds it in time.
            let [lo, hi, flips] = [0, 14, 0];
            for (;;) {
              const mid = (lo + hi) >> 1;
              flips++;
              const card = r.cards[mid] as number;
              if (card === r.target) break;
              if (card < r.target) lo = mid + 1;
              else hi = mid - 1;
            }
            expect(flips).toBeLessThanOrEqual(r.flips);
            expect(flips).toBeGreaterThan(1);
          }
          if (r.kind === 'stack') {
            expect(r.moves).toHaveLength(r.text.length);
            expect(r.moves.slice(0, -1)).not.toContain('broken');
            const left = r.moves.filter((m) => m === 'push').length;
            if (r.moves.at(-1) !== 'broken')
              expect(left).toBe(r.moves.filter((m) => m === 'pop').length);
          }
          if (r.kind === 'walk') {
            expect([...r.order].sort()).toEqual(r.nodes.map((n) => n.id).sort());
            const spots = r.nodes.map((n) => `${n.x},${n.y}`);
            expect(new Set(spots).size).toBe(spots.length);
          }
          if (r.kind === 'race') {
            expect(r.options).toHaveLength(4);
            expect(r.options).toContain(r.answer);
          }
          if (r.kind === 'order') expect(r.tiles).not.toEqual(r.program.lines.map((_, i) => i));
        }
      }
    expect(roundsFor('mix', 7)).toEqual(roundsFor('mix', 7));
    expect(roundsFor('mix', 7)).not.toEqual(roundsFor('mix', 8));
  });

  it('knows its brackets and its trees', () => {
    expect(movesFor([...'([])'])).toEqual(['push', 'push', 'pop', 'pop']);
    expect(movesFor([...'([)'])).toEqual(['push', 'push', 'broken']);
    expect(movesFor([...')'])).toEqual(['broken']);
    const nodes = [
      { id: 'A', x: 1, y: 0, left: 'B', right: 'C' },
      { id: 'B', x: 0, y: 1 },
      { id: 'C', x: 3, y: 1, left: 'D' },
      { id: 'D', x: 2, y: 2 },
    ];
    expect(walk(nodes, 'level').join('')).toBe('ABCD');
    expect(walk(nodes, 'pre').join('')).toBe('ABCD');
    expect(walk(nodes, 'in').join('')).toBe('BADC');
  });
});

it('opens one chest for each day with every quest done', () => {
  const day = '2026-12-23';
  const one = (over: Partial<Played>): Played => ({
    game: 'bug',
    day,
    right: 5,
    total: 5,
    combo: 5,
    ...over,
  });
  expect(questsOn(day, []).map((q) => q.at)).toEqual([0, 0, 0]);
  expect(questsOn(day, [])[0]?.id).toBe('mix');
  const full = [one({ game: 'mix', right: 8, total: 8, combo: 8 }), one({}), one({ game: 'walk' })];
  expect(allDone(questsOn(day, full))).toBe(true);
  expect(chestsIn(full)).toBe(1);
  expect(
    chestsIn([
      ...full,
      ...full.map((p) => ({ ...p, day: '2026-12-24' })),
      one({ day: '2026-12-25' }),
    ]),
  ).toBe(2);
  expect(allDone(questsOn(day, full.slice(1)))).toBe(false);
});
