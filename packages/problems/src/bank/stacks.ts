// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { letters, noise, one, seq, spans, subsets, sum } from './kit.ts';

const pattern = 'Stack';
const strings = 'Strings';
const flip = (s) => [...s].reverse().join('');
const balanced = (s) => {
  let d = 0;
  for (const c of s) {
    d += c === '(' ? 1 : c === ')' ? -1 : 0;
    if (d < 0) return false;
  }
  return d === 0;
};
const ROMAN = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
const roman = (n) => {
  let s = '';
  for (const [v, r] of ROMAN)
    while (n >= v) {
      s += r;
      n -= v;
    }
  return s;
};
const plainRoman = (n) =>
  [
    ['', 'M', 'MM', 'MMM'],
    ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'],
    ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'],
    ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'],
  ]
    .map((t, i) => t[Math.floor(n / 10 ** (3 - i)) % 10])
    .join('');

export default [
  problem({
    title: 'Missing brackets',
    level: 'Medium',
    pattern,
    say: 'A formula contains only `(` and `)`. You may insert brackets anywhere. Return the fewest insertions that make every bracket matched.',
    limits: ['0 ≤ formula.length ≤ 200,000'],
    sig: 'missingBrackets(formula: string) -> int',
    samples: [[['())']], [['(((']]],
    edges: [[''], [')('], ['()']],
    random: (r, n) => [r.text(Math.min(n, 200), '()')],
    scale: (n) => [')('.repeat(n >> 1)],
    maxN: 200_000,
    solve: (s) => {
      let open = 0;
      let add = 0;
      for (const c of s)
        if (c === '(') open++;
        else if (open) open--;
        else add++;
      return add + open;
    },
    brute: (s) => {
      let t = s;
      while (t.includes('()')) t = t.replace('()', '');
      return t.length;
    },
    hints: [
      'Remove every matched pair in your head. What is left?',
      'Each bracket left over needs exactly one partner.',
      'Count open brackets. A closing one uses up an open one, or else needs an insertion. Add the open ones left at the end.',
    ],
    approach:
      'Only one bracket type exists, so the stack shrinks to a counter. Closing brackets with nothing to match and opening brackets left at the end each cost one insertion.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Backwards calculator',
    level: 'Medium',
    pattern,
    say: 'An old calculator puts the operator **after** its two numbers: `3 4 +` means 3 + 4. Evaluate `tokens`, where each is a whole number or one of `+ - * /`. Division drops the fraction, rounding toward zero.',
    limits: [
      '1 ≤ tokens.length ≤ 20,000',
      'The input is always valid and never divides by zero',
      'Every step fits in a 32-bit integer',
    ],
    sig: 'backwardsCalculator(tokens: string[]) -> int',
    samples: [
      [[['2', '1', '+', '3', '*']], '(2 + 1) × 3.'],
      [[['7', '-2', '/']], '−3.5 becomes −3.'],
    ],
    edges: [[['5']], [['4', '6', '-']]],
    random: (r, n) => {
      const out = [String(r.int(-9, 9))];
      for (let i = 0; i < Math.min(n, 7); i++) {
        const op = r.text(1, '+-*/');
        out.push(String(op === '/' ? r.int(1, 9) : r.int(-9, 9)), op);
      }
      return [out];
    },
    scale: (n) => [['1', ...seq(n >> 1, (i) => ['1', i % 2 ? '-' : '+']).flat()]],
    maxN: 20_000,
    solve: (t) => {
      const s = [];
      for (const x of t) {
        if (/\d/.test(x)) s.push(Number(x));
        else {
          const b = s.pop();
          const a = s.pop();
          s.push(x === '+' ? a + b : x === '-' ? a - b : x === '*' ? a * b : Math.trunc(a / b));
        }
      }
      return s[0] + 0;
    },
    brute: (t) => {
      const a = [...t];
      while (a.length > 1) {
        const i = a.findIndex((x) => /^[-+*/]$/.test(x));
        const [x, y] = [Number(a[i - 2]), Number(a[i - 1])];
        const v = { '+': x + y, '-': x - y, '*': x * y, '/': Math.trunc(x / y) }[a[i]];
        a.splice(i - 2, 3, String(v));
      }
      return Number(a[0]) + 0;
    },
    hints: [
      'When you meet an operator, which numbers does it use?',
      'The two most recent ones. What gives you the most recent things first?',
      'Push numbers. On an operator pop two, and mind the order: the first one popped is on the right.',
    ],
    approach:
      'A stack always has the latest values on top. The second value popped is the left side, which matters for minus and divide. Python rounds `//` down, so use `int(a / b)` there.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Taller around the circle',
    level: 'Medium',
    pattern,
    say: 'People stand in a circle, all looking the same way round. For each person, return the height of the next **taller** person ahead of them, or −1 if there is none.',
    limits: ['1 ≤ heights.length ≤ 100,000', '−1,000,000 ≤ heights[i] ≤ 1,000,000'],
    sig: 'tallerInCircle(heights: int[]) -> int[]',
    samples: [[[[1, 2, 1]], 'The last person looks round to the 2.']],
    edges: [[[5]], [[3, 3]], [[3, 2, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => n - i)],
    maxN: 100_000,
    solve: (a) => {
      const n = a.length;
      const out = new Array(n).fill(-1);
      const s = [];
      for (let i = 0; i < 2 * n; i++) {
        while (s.length && a[s.at(-1)] < a[i % n]) out[s.pop()] = a[i % n];
        if (i < n) s.push(i);
      }
      return out;
    },
    brute: (a) => a.map((x, i) => [...a.slice(i + 1), ...a.slice(0, i)].find((y) => y > x) ?? -1),
    hints: [
      'Solve it for a line first. Who is waiting for an answer?',
      'Everyone who has not seen a taller person yet. A tall newcomer answers several at once.',
      'Keep waiting people on a stack. Go around twice, but only add people the first time.',
    ],
    approach:
      'The stack holds people still waiting, tallest at the bottom. Each new height answers everyone shorter on top. A second lap lets people near the end look past the start.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Poster across the skyline',
    level: 'Hard',
    pattern,
    say: 'Buildings one metre wide stand side by side. Return the area of the largest rectangular poster that fits entirely on their front walls.',
    limits: ['1 ≤ heights.length ≤ 100,000', '0 ≤ heights[i] ≤ 10,000'],
    sig: 'largestPoster(heights: int[]) -> int',
    samples: [[[[2, 1, 5, 6, 2, 3]], 'Two wide and 5 high.']],
    edges: [[[0]], [[3]], [[2, 2, 2]], [[1, 2, 3]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => Math.floor((i * 10_000) / n))],
    maxN: 100_000,
    solve: (a) => {
      const s = [-1];
      let best = 0;
      for (let i = 0; i <= a.length; i++) {
        const h = i < a.length ? a[i] : -1;
        while (s.length > 1 && a[s.at(-1)] >= h) {
          const t = a[s.pop()];
          best = Math.max(best, t * (i - s.at(-1) - 1));
        }
        s.push(i);
      }
      return best;
    },
    brute: (a) =>
      Math.max(...spans(a.length).map(([i, j]) => (j - i) * Math.min(...a.slice(i, j)))),
    hints: [
      'Suppose a poster is as tall as one particular building. How wide can it be?',
      'It stretches until the first shorter building on each side.',
      'Keep a stack of rising heights. When a shorter one arrives, everything taller on the stack has just found its right edge.',
    ],
    approach:
      'For each building, find the nearest shorter one on both sides. With a rising stack, popping a building reveals both: the newcomer on the right and the new top on the left. A final height below zero flushes the stack.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Trolleys on one track',
    level: 'Medium',
    pattern,
    say: 'Trolleys stand on a track. Positive numbers roll right and negative ones roll left, all at the same speed. The size is the weight. When two meet, the lighter is removed, and equal weights are both removed. Return the trolleys left at the end, in order.',
    limits: ['1 ≤ trolleys.length ≤ 100,000', '−1,000 ≤ trolleys[i] ≤ 1,000, never 0'],
    sig: 'trolleysLeft(trolleys: int[]) -> int[]',
    samples: [[[[5, 10, -5]]], [[[8, -8]]], [[[-2, -1, 1, 2]], 'They never meet.']],
    edges: [[[1]], [[10, 2, -5]], [[1, -2, -2]]],
    random: (r, n) => [r.ints(one(n), -6, 6).map((x) => x || 1)],
    scale: (n) => [seq(n, (i) => (i < n / 2 ? 1 + (i % 9) : -1 - (i % 9)))],
    maxN: 100_000,
    solve: (a) => {
      const s = [];
      for (const x of a) {
        let alive = true;
        while (alive && x < 0 && s.at(-1) > 0) {
          const t = s.at(-1);
          if (t <= -x) s.pop();
          if (t >= -x) alive = false;
        }
        if (alive) s.push(x);
      }
      return s;
    },
    brute: (a) => {
      const l = [...a];
      for (;;) {
        const i = l.findIndex((x, j) => x > 0 && l[j + 1] < 0);
        if (i < 0) return l;
        const d = l[i] + l[i + 1];
        if (d > 0) l.splice(i + 1, 1);
        else if (d < 0) l.splice(i, 1);
        else l.splice(i, 2);
      }
    },
    hints: [
      'Which two neighbours can meet?',
      'Only a right-roller followed by a left-roller. What does a new left-roller hit first?',
      'Keep survivors on a stack. A left-roller fights the top while it rolls right, until one of them is gone.',
    ],
    approach:
      'A new left-roller meets the most recent right-roller first, which is the top of a stack. Keep resolving until it is removed, or until nothing on top rolls toward it.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Tidy the folder path',
    level: 'Medium',
    pattern,
    say: 'Simplify an absolute folder path. `.` means "here", `..` means "one level up" and repeated slashes count as one. Going up from the root stays at the root. The result starts with `/` and has no slash at the end, unless it is just `/`.',
    limits: [
      '1 ≤ path.length ≤ 100,000',
      'Letters, digits, dots, underscores and slashes',
      'Starts with /',
    ],
    sig: 'tidyPath(path: string) -> string',
    samples: [
      [['/home//user/./docs/../pics/']],
      [['/../']],
      [['/a/...'], 'Three dots are an ordinary name.'],
    ],
    edges: [['/'], ['/a/..'], ['/a/../../b']],
    random: (r, n) => [`/${seq(n, () => ['a', 'b', '.', '..', '', '...'][r.int(0, 5)]).join('/')}`],
    scale: (n) => ['/ab/cd/..'.repeat(Math.floor(n / 9)) || '/'],
    maxN: 100_000,
    solve: (p) => {
      const s = [];
      for (const x of p.split('/'))
        if (x === '..') s.pop();
        else if (x && x !== '.') s.push(x);
      return `/${s.join('/')}`;
    },
    brute: (p) => {
      let l = p.split('/').filter((x) => x && x !== '.');
      for (;;) {
        const i = l.indexOf('..');
        if (i < 0) return `/${l.join('/')}`;
        l = i ? [...l.slice(0, i - 1), ...l.slice(i + 1)] : l.slice(1);
      }
    },
    hints: [
      'Split on slashes. What kinds of pieces do you get?',
      '`..` cancels the most recent real folder.',
      'Push names, pop on `..`, and ignore empty pieces and single dots. Popping an empty stack does nothing.',
    ],
    approach:
      'After splitting, each piece either adds a folder, removes the latest one or does nothing. A stack holds the current path.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Unfold the pattern',
    level: 'Medium',
    pattern,
    say: 'Knitting patterns are shortened as `3[ab]`, meaning `ab` three times. They can be nested. Write out the full pattern.',
    limits: [
      '1 ≤ pattern.length ≤ 2,000',
      'Every repeat count is between 1 and 300',
      'The full pattern has at most 100,000 letters',
      'The input is always valid',
    ],
    sig: 'unfoldPattern(pattern: string) -> string',
    samples: [[['3[a]2[bc]']], [['2[a2[c]]']], [['ab2[cd]e']]],
    edges: [['a'], ['10[a]'], ['1[1[b]]']],
    random: (r, n) => {
      const go = (d) =>
        d > 2 || r.int(0, 1)
          ? r.text(r.int(1, 2), 'abc')
          : `${r.int(1, 3)}[${go(d + 1)}]${go(d + 1)}`;
      return [seq(Math.min(1 + (n >> 2), 6), () => go(0)).join('')];
    },
    scale: (n) => ['2[a]b'.repeat(Math.floor(n / 5))],
    maxN: 2000,
    solve: (s) => {
      const st = [];
      let k = 0;
      let cur = [];
      for (const c of s)
        if (c >= '0' && c <= '9') k = k * 10 + Number(c);
        else if (c === '[') {
          st.push([cur, k]);
          cur = [];
          k = 0;
        } else if (c === ']') {
          const [before, n] = st.pop();
          before.push(cur.join('').repeat(n));
          cur = before;
        } else cur.push(c);
      return cur.join('');
    },
    brute: (s) => {
      let t = s;
      while (t.includes('[')) t = t.replace(/(\d+)\[([a-z]*)\]/, (_, k, x) => x.repeat(k));
      return t;
    },
    hints: [
      'Unfold the innermost brackets by hand. What did you need to remember while inside?',
      'The text before the bracket, and its count.',
      'On `[` save both on a stack and start fresh. On `]` repeat what you have and attach it to the saved text.',
    ],
    approach:
      'Opening a bracket pauses the current text, and closing it resumes. Keep the paused text and its count on a stack. Counts can have several digits, so build them up digit by digit.',
    cost: ['O(output)', 'O(output)'],
  }),
  problem({
    title: 'Cheapest-looking price tag',
    level: 'Medium',
    pattern,
    say: 'You must remove exactly `cuts` digits from a price tag so that the number left is as small as possible. Digits keep their order. Return it without leading zeros, or `0` if nothing is left.',
    limits: [
      '1 ≤ cuts ≤ price.length ≤ 100,000',
      'Digits only, no leading zeros unless the price is 0',
    ],
    sig: 'smallestTag(price: string, cuts: int) -> string',
    samples: [[['1432219', 3]], [['10200', 1], 'Remove the 1 to get 0200.'], [['10', 2]]],
    edges: [
      ['9', 1],
      ['112', 1],
      ['1234', 2],
    ],
    random: (r, n) => {
      const k = Math.min(n, 160);
      const s = String(r.int(1, 9)) + r.text(Math.max(0, k - 1), '0123');
      return [s, r.int(1, s.length)];
    },
    scale: (n) => [seq(n, (i) => String(9 - Math.floor((i * 9) / n))).join(''), n >> 1],
    maxN: 100_000,
    solve: (s, k) => {
      const st = [];
      for (const c of s) {
        while (k && st.length && st.at(-1) > c) {
          st.pop();
          k--;
        }
        st.push(c);
      }
      const t = st
        .slice(0, st.length - k)
        .join('')
        .replace(/^0+/, '');
      return t || '0';
    },
    brute: (s, k) => {
      const all = subsets([...s])
        .filter((x) => x.length === s.length - k)
        .map((x) => BigInt(x.join('') || '0'));
      all.sort((a, b) => Number(a - b));
      return String(all[0]);
    },
    hints: [
      'Which matters more, the first digit or the last?',
      'If a digit is larger than the one after it, removing it makes the number smaller.',
      'Keep the digits on a stack. While the top is larger than the new digit and you have cuts left, pop it. Spend spare cuts at the end.',
    ],
    approach:
      'An earlier smaller digit beats anything later, so remove a larger digit as soon as a smaller one follows. If the digits only rise, no pops happen and the spare cuts come off the end.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Stack with a low-water mark',
    level: 'Medium',
    pattern,
    say: 'Process commands on a stack of plates. `[1, x]` puts plate `x` on top, `[2]` removes the top plate, and `[3]` asks for the smallest plate in the stack. Return the answers to every `[3]`.\n\nEach command must take constant time.',
    limits: [
      '1 ≤ commands.length ≤ 100,000',
      '−1,000,000 ≤ x ≤ 1,000,000',
      'The stack is never empty for [2] and [3]',
    ],
    sig: 'lowWater(commands: int[][]) -> int[]',
    samples: [
      [[[[1, 5], [1, 2], [3], [2], [3]]], 'The smallest is 2, then 5 after it is removed.'],
    ],
    edges: [[[[1, 1], [3]]], [[[1, 2], [1, 2], [2], [3]]]],
    random: (r, n) => {
      let d = 0;
      return [
        seq(one(n), () => {
          const t = d ? r.int(1, 3) : 1;
          if (t === 1) {
            d++;
            return [1, r.int(-9, 9)];
          }
          if (t === 2) d--;
          return [t];
        }),
      ];
    },
    scale: (n) => [seq(n, (i) => (i % 2 ? [3] : [1, -i]))],
    maxN: 100_000,
    solve: (c) => {
      const s = [];
      const out = [];
      for (const [t, x] of c)
        if (t === 1) s.push([x, s.length ? Math.min(x, s.at(-1)[1]) : x]);
        else if (t === 2) s.pop();
        else out.push(s.at(-1)[1]);
      return out;
    },
    brute: (c) => {
      const s = [];
      const out = [];
      for (const [t, x] of c)
        if (t === 1) s.push(x);
        else if (t === 2) s.pop();
        else out.push(Math.min(...s));
      return out;
    },
    hints: [
      'One variable for the minimum breaks when that plate is removed.',
      'What was the minimum before it arrived? Where could you have written that down?',
      'Store with every plate the smallest value from there down.',
    ],
    approach:
      'The minimum of a stack depends only on what is below, so save it beside each plate when it is added. Removing a plate brings back the earlier minimum by itself.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Till receipt maths',
    level: 'Medium',
    pattern,
    say: 'Evaluate a sum such as `3+2*2`, with `*` and `/` before `+` and `-`. There are no brackets. Division drops the fraction. Spaces may appear anywhere between numbers and signs.',
    limits: [
      '1 ≤ sum.length ≤ 100,000',
      'Numbers are 0 or more, and never divided by zero',
      'Every step fits in a 32-bit integer',
    ],
    sig: 'receiptMaths(sum: string) -> int',
    samples: [[['3+2*2']], [[' 7/2 - 1 ']]],
    edges: [['42'], ['1-1-1'], ['8/3*2'], ['2*3*4']],
    random: (r, n) => {
      let s = String(r.int(0, 9));
      let since = 0;
      for (let i = 0; i < Math.min(n, 60); i++) {
        const op = since > 4 ? '-' : r.text(1, '+-*/');
        since = '*/'.includes(op) ? since + 1 : 0;
        s += ` ${op}${r.int(1, 12)}`;
      }
      return [s];
    },
    scale: (n) => [`1${'+2*3-4'.repeat(Math.floor(n / 6))}`],
    maxN: 100_000,
    solve: (s) => {
      let total = 0;
      let last = 0;
      let num = 0;
      let op = '+';
      for (const c of `${s}+`) {
        if (c === ' ') continue;
        if (c >= '0' && c <= '9') {
          num = num * 10 + Number(c);
          continue;
        }
        if (op === '+' || op === '-') {
          total += last;
          last = op === '+' ? num : -num;
        } else last = op === '*' ? last * num : Math.trunc(last / num);
        op = c;
        num = 0;
      }
      return total + last + 0;
    },
    brute: (s) => {
      const t = s.match(/\d+|[-+*/]/g).map((x) => (/\d/.test(x) ? Number(x) : x));
      for (const ops of ['*/', '+-'])
        for (let i = 1; i < t.length; )
          if (ops.includes(t[i])) {
            const [a, o, b] = t.slice(i - 1, i + 2);
            t.splice(
              i - 1,
              3,
              o === '*' ? a * b : o === '/' ? Math.trunc(a / b) : o === '+' ? a + b : a - b,
            );
          } else i += 2;
      return t[0];
    },
    hints: [
      'Which part of the sum can you be sure of while reading left to right?',
      'Everything before the latest `+` or `-`. The last term may still grow.',
      'Keep a settled total and the last term. `*` and `/` change the last term, `+` and `-` settle it.',
    ],
    approach:
      'Multiplication only touches the most recent term, so keep that apart from the settled total. A stack of terms works as well. Adding a final `+` saves you from handling the last number separately.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Single-lane road',
    level: 'Medium',
    pattern,
    say: 'Cars drive to a town at distance `town` on a road with no overtaking. A faster car that catches a slower one follows it at the same speed, and they arrive as one group. Catching up exactly at the town counts. Return the number of groups that arrive.',
    limits: [
      '1 ≤ positions.length = speeds.length ≤ 100,000',
      '0 ≤ positions[i] < town ≤ 1,000,000, all different',
      '1 ≤ speeds[i] ≤ 1,000,000',
    ],
    sig: 'groupsArriving(town: int, positions: int[], speeds: int[]) -> int',
    samples: [[[12, [10, 8, 0, 5, 3], [2, 4, 1, 1, 3]]]],
    edges: [
      [10, [3], [3]],
      [10, [0, 5], [2, 1]],
      [10, [0, 5], [1, 1]],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), 40);
      const p = r.shuffle(seq(60, (i) => i)).slice(0, k);
      return [60, p, r.ints(k, 1, 9)];
    },
    scale: (n) => [1_000_000, seq(n, (i) => i), seq(n, (i) => 1 + noise(i, 1000))],
    maxN: 100_000,
    solve: (t, p, v) => {
      const o = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
      let g = 0;
      let d = 0;
      let s = 1;
      for (const i of o)
        if ((t - p[i]) * s > d * v[i]) {
          g++;
          d = t - p[i];
          s = v[i];
        }
      return g;
    },
    brute: (t, p, v) => {
      const time = (i) => (t - p[i]) / v[i];
      return p.filter((_, i) => p.every((q, j) => q <= p[i] || time(j) < time(i) - 1e-9)).length;
    },
    hints: [
      'Ignore the other cars. When would each car arrive?',
      'A car joins the group ahead if it would arrive no later. Which car should you look at first?',
      'Sort from closest to the town. A car starts a new group only when its own time is longer than the group ahead.',
    ],
    approach:
      'Going from the front, a group is as slow as its slowest leader. A car behind forms a new group only if it needs strictly longer. Compare times by cross-multiplying to avoid rounding errors.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Best day so far',
    level: 'Medium',
    pattern,
    say: 'For each day, return how many days in a row, ending with that day, had sales **no higher** than that day. The day itself counts.',
    limits: ['1 ≤ sales.length ≤ 200,000', '0 ≤ sales[i] ≤ 1,000,000'],
    sig: 'salesSpans(sales: int[]) -> int[]',
    samples: [[[[100, 80, 60, 70, 60, 75, 85]]]],
    edges: [[[1]], [[2, 2]], [[3, 2, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => i)],
    maxN: 200_000,
    solve: (a) => {
      const s = [];
      return a.map((x, i) => {
        while (s.length && a[s.at(-1)] <= x) s.pop();
        const v = i - (s.at(-1) ?? -1);
        s.push(i);
        return v;
      });
    },
    brute: (a) =>
      a.map((x, i) => {
        let j = i;
        while (j >= 0 && a[j] <= x) j--;
        return i - j;
      }),
    hints: [
      'You are looking for the last day that beat today.',
      'Once today beats an earlier day, will that day ever matter again?',
      'Keep a stack of days with falling sales. Pop those no higher than today. The top is the day that beat it.',
    ],
    approach:
      'Days beaten by a later day are hidden behind it forever, so pop them. What stays on the stack is in falling order, and its top is the nearest higher day.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Popping bubbles',
    level: 'Medium',
    pattern,
    say: 'Bubbles are letters in a row. When `size` equal letters sit side by side they pop, and the row closes up, which can cause more pops. Return the final row. The order of popping does not change the result.',
    limits: ['1 ≤ bubbles.length ≤ 100,000', '2 ≤ size ≤ 1,000', 'Lowercase English letters only'],
    sig: 'popBubbles(bubbles: string, size: int) -> string',
    samples: [[['deeedbbcccbdaa', 3]], [['abba', 2]]],
    edges: [
      ['a', 2],
      ['aa', 2],
      ['aaa', 2],
    ],
    random: (r, n) => [r.text(one(n), 'ab'), r.int(2, 3)],
    scale: (n) => ['a'.repeat(n >> 1) + 'b'.repeat(n >> 1), 999],
    maxN: 100_000,
    solve: (s, k) => {
      const st = [];
      for (const c of s) {
        if (st.at(-1)?.[0] === c) st.at(-1)[1]++;
        else st.push([c, 1]);
        if (st.at(-1)[1] === k) st.pop();
      }
      return st.map(([c, n]) => c.repeat(n)).join('');
    },
    brute: (s, k) => {
      for (let t = s; ; ) {
        const i = seq(Math.max(0, t.length - k + 1), (j) => j).find(
          (j) => new Set(t.slice(j, j + k)).size === 1,
        );
        if (i === undefined) return t;
        t = t.slice(0, i) + t.slice(i + k);
      }
    },
    hints: [
      'After a pop, which letters become neighbours?',
      'The new letter and the one just before the popped group. Something should remember that one.',
      'Keep a stack of letter and run length. Extend the top run, and pop it when it reaches `size`.',
    ],
    approach:
      'Store runs, not single letters. When a run pops, the run beneath is on top again, so the next letter can join it directly.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Plate order puzzle',
    level: 'Medium',
    pattern,
    say: 'Clean plates are put on a stack in the order `added`. At any moment a waiter may take the top plate. Return whether the waiter could have taken them in the order `taken`. All plate numbers are different.',
    limits: [
      '1 ≤ added.length = taken.length ≤ 100,000',
      '`taken` has the same numbers as `added`',
    ],
    sig: 'possibleOrder(added: int[], taken: int[]) -> bool',
    samples: [
      [
        [
          [1, 2, 3, 4, 5],
          [4, 5, 3, 2, 1],
        ],
      ],
      [
        [
          [1, 2, 3],
          [3, 1, 2],
        ],
        '2 is on top of 1.',
      ],
    ],
    edges: [
      [[1], [1]],
      [
        [1, 2],
        [2, 1],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(one(n), r.int(1, 5));
      const a = seq(k, (i) => i);
      return [a, r.shuffle([...a])];
    },
    scale: (n) => [seq(n, (i) => i), seq(n, (i) => n - 1 - i)],
    maxN: 100_000,
    solve: (a, b) => {
      const s = [];
      let j = 0;
      for (const x of a) {
        s.push(x);
        while (s.length && s.at(-1) === b[j]) {
          s.pop();
          j++;
        }
      }
      return s.length === 0;
    },
    brute: (a, b) => {
      const go = (i, s, out) =>
        out.length === a.length
          ? out.join() === b.join()
          : (i < a.length && go(i + 1, [...s, a[i]], out)) ||
            (s.length > 0 && go(i, s.slice(0, -1), [...out, s.at(-1)]));
      return go(0, [], []);
    },
    hints: [
      'Act it out with a real stack.',
      'If the top plate is the next one to be taken, is there any reason to wait?',
      'Add plates one at a time, and take from the top while it matches the next in `taken`. An empty stack at the end means yes.',
    ],
    approach:
      'Waiting never helps when the top is the plate you need, because later plates would only cover it. So the simulation has no choices to make.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Longest tidy brackets',
    level: 'Hard',
    pattern,
    say: 'Return the length of the longest unbroken part of `text` in which every bracket is correctly matched.',
    limits: ['0 ≤ text.length ≤ 200,000', 'Only ( and )'],
    sig: 'longestTidy(text: string) -> int',
    samples: [[[')()())']], [['(()']]],
    edges: [[''], ['('], ['()(()'], ['(())()']],
    random: (r, n) => [r.text(n, '()')],
    scale: (n) => ['('.repeat(n >> 1) + ')'.repeat(n >> 1)],
    maxN: 200_000,
    solve: (s) => {
      const st = [-1];
      let best = 0;
      for (let i = 0; i < s.length; i++)
        if (s[i] === '(') st.push(i);
        else {
          st.pop();
          if (st.length) best = Math.max(best, i - st.at(-1));
          else st.push(i);
        }
      return best;
    },
    brute: (s) =>
      Math.max(
        0,
        ...spans(s.length)
          .filter(([i, j]) => balanced(s.slice(i, j)))
          .map(([i, j]) => j - i),
      ),
    hints: [
      'Which brackets can never be part of an answer?',
      'Unmatched ones. They act as walls between tidy parts.',
      'Keep positions of unmatched brackets on a stack, starting with −1. After each match, the distance to the top is the tidy length ending here.',
    ],
    approach:
      'The stack holds positions of brackets that are still unmatched. After matching, everything between the current position and the new top is tidy. The −1 at the bottom stands for a wall before the start.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Weakest link in every chain',
    level: 'Hard',
    pattern,
    say: 'A chain is any unbroken stretch of links, and it is as strong as its weakest link. Return the total strength of **every** possible chain, modulo 1,000,000,007.',
    limits: ['1 ≤ links.length ≤ 100,000', '1 ≤ links[i] ≤ 10,000'],
    sig: 'totalStrength(links: int[]) -> int',
    samples: [[[[3, 1, 2]], '3 + 1 + 2, then 1 + 1, then 1.']],
    edges: [[[1]], [[2, 2]], [[1, 2, 3]]],
    random: (r, n) => [r.ints(one(n), 1, 9)],
    scale: (n) => [seq(n, (i) => 1 + noise(i, 10_000))],
    maxN: 100_000,
    solve: (a) => {
      const M = 1_000_000_007;
      const s = [];
      const end = [];
      let out = 0;
      a.forEach((x, i) => {
        while (s.length && a[s.at(-1)] >= x) s.pop();
        const p = s.length ? s.at(-1) : -1;
        end[i] = ((i - p) * x + (p >= 0 ? end[p] : 0)) % M;
        out = (out + end[i]) % M;
        s.push(i);
      });
      return out;
    },
    brute: (a) => sum(spans(a.length).map(([i, j]) => Math.min(...a.slice(i, j)))) % 1_000_000_007,
    hints: [
      'Turn it around: for how many chains is a given link the weakest?',
      'As many as its reach to the left times its reach to the right. Where does the reach stop?',
      'At the nearest weaker link on each side. Find those with a rising stack, and let only one side stop at equal links.',
    ],
    approach:
      'Let `end[i]` be the total over chains ending at `i`. Chains that reach past the nearest weaker link `p` have the same strengths as those ending at `p`, and the other `i − p` have strength `links[i]`. A rising stack finds `p`.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Nested gift boxes',
    level: 'Medium',
    pattern,
    say: 'Matched brackets describe gift boxes. An empty box `()` is worth 1. Boxes side by side add up. A box around other boxes is worth **twice** its contents. Return the total worth.',
    limits: ['2 ≤ boxes.length ≤ 60', 'Always correctly matched'],
    sig: 'giftWorth(boxes: string) -> int',
    samples: [[['()()']], [['(()(()))'], '2 × (1 + 2).']],
    edges: [['()'], ['(())']],
    random: (r, n) => {
      const go = (k) => {
        if (!k) return '';
        const i = r.int(0, k - 1);
        return `(${go(i)})${go(k - 1 - i)}`;
      };
      return [go(Math.min(one(n), 25))];
    },
    scale: (n) => ['(())'.repeat(n >> 2)],
    maxN: 60,
    solve: (s) => {
      let d = 0;
      let out = 0;
      for (let i = 0; i < s.length; i++)
        if (s[i] === '(') d++;
        else {
          d--;
          if (s[i - 1] === '(') out += 2 ** d;
        }
      return out;
    },
    brute: (s) => {
      const go = (t) => {
        if (!t) return 0;
        let d = 0;
        for (let i = 0; ; i++) {
          d += t[i] === '(' ? 1 : -1;
          if (!d) return (i === 1 ? 1 : 2 * go(t.slice(1, i))) + go(t.slice(i + 1));
        }
      };
      return go(s);
    },
    hints: [
      'How much does one empty box deep inside add to the total?',
      'It doubles once for each box around it.',
      'Track the depth. At each `()` add 2 to the power of the depth outside it.',
    ],
    approach:
      'Only the empty boxes create value, and each layer doubles it. Adding `2^depth` for every `()` gives the total with no stack.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Low, high, middle',
    level: 'Medium',
    pattern,
    say: 'Return whether there are three days in order, `i < j < k`, where day `i` is the lowest, day `j` the highest and day `k` strictly between them.',
    limits: ['1 ≤ values.length ≤ 200,000', '−1,000,000 ≤ values[i] ≤ 1,000,000'],
    sig: 'lowHighMiddle(values: int[]) -> bool',
    samples: [[[[3, 1, 4, 2]], '1, 4, 2.'], [[[1, 2, 3]]]],
    edges: [[[1]], [[1, 1, 1]], [[1, 3, 1]], [[-1, 3, 2, 0]]],
    random: (r, n) => [r.ints(Math.min(one(n), r.int(1, 9)), 0, 6)],
    scale: (n) => [seq(n, (i) => i)],
    maxN: 200_000,
    solve: (a) => {
      const s = [];
      let mid = -Infinity;
      for (let i = a.length - 1; i >= 0; i--) {
        if (a[i] < mid) return true;
        while (s.length && s.at(-1) < a[i]) mid = s.pop();
        s.push(a[i]);
      }
      return false;
    },
    brute: (a) =>
      a.some((x, i) => a.some((y, j) => a.some((z, k) => i < j && j < k && x < z && z < y))),
    hints: [
      'It helps to fix the middle value. What makes a good one?',
      'As large as possible, as long as something larger stands before it.',
      'Go from the right with a stack. When a value pops smaller ones, the largest popped is the best middle so far. Any later value below it finishes the pattern.',
    ],
    approach:
      'Scan from the right keeping the best "middle", meaning the largest value that already has a higher one before it. As soon as you see a value below it, all three exist.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Longest mirror inside',
    level: 'Medium',
    pattern: strings,
    say: 'Return the longest unbroken part of `text` that reads the same in both directions. If several are equally long, return the first.',
    limits: ['1 ≤ text.length ≤ 1,000', 'Lowercase letters and digits'],
    sig: 'longestMirror(text: string) -> string',
    samples: [[['babad'], 'aba is just as long but starts later.'], [['cbbd']]],
    edges: [['a'], ['ab'], ['aaaa']],
    random: (r, n) => [r.text(one(n), 'ab')],
    scale: (n) => ['a'.repeat(n)],
    maxN: 1000,
    growth: 2,
    solve: (s) => {
      let at = 0;
      let len = 0;
      for (let c = 0; c < s.length; c++)
        for (const w of [0, 1]) {
          let l = c;
          let r = c + w;
          while (l >= 0 && r < s.length && s[l] === s[r]) {
            l--;
            r++;
          }
          if (r - l - 1 > len) {
            len = r - l - 1;
            at = l + 1;
          }
        }
      return s.slice(at, at + len);
    },
    brute: (s) => {
      for (let k = s.length; ; k--)
        for (let i = 0; i + k <= s.length; i++)
          if (s.slice(i, i + k) === flip(s.slice(i, i + k))) return s.slice(i, i + k);
    },
    hints: [
      'Every mirror has a centre. How many centres are there?',
      'Each letter, and each gap between letters, for even lengths.',
      'Grow outward from every centre while both sides match, and keep the longest.',
    ],
    approach:
      'There are `2n − 1` centres, and growing each takes at most n steps. Forgetting the gaps misses mirrors of even length.',
    cost: ['O(n²)', 'O(1)'],
  }),
  problem({
    title: 'Count the mirrors',
    level: 'Medium',
    pattern: strings,
    say: 'Return how many unbroken parts of `text` read the same in both directions. Parts at different positions count separately.',
    limits: ['1 ≤ text.length ≤ 1,000', 'Lowercase English letters only'],
    sig: 'countMirrors(text: string) -> int',
    samples: [[['abc'], 'Each single letter.'], [['aaa']]],
    edges: [['a'], ['abba']],
    random: (r, n) => [r.text(one(n), 'ab')],
    scale: (n) => ['a'.repeat(n)],
    maxN: 1000,
    growth: 2,
    solve: (s) => {
      let k = 0;
      for (let c = 0; c < 2 * s.length; c++) {
        let l = c >> 1;
        let r = l + (c & 1);
        while (l >= 0 && r < s.length && s[l--] === s[r++]) k++;
      }
      return k;
    },
    brute: (s) => spans(s.length).filter(([i, j]) => s.slice(i, j) === flip(s.slice(i, j))).length,
    hints: [
      'If you know a mirror, what can you say about it with the ends removed?',
      'So mirrors with the same centre nest inside each other.',
      'Grow from every letter and every gap, and add one for each step that still matches.',
    ],
    approach:
      'Each successful step outward from a centre is one more mirror. Count them over all letters and gaps.',
    cost: ['O(n²)', 'O(1)'],
  }),
  problem({
    title: 'Same necklace',
    level: 'Easy',
    pattern: strings,
    say: 'Two necklaces are written as letters, starting from the clasp. Return whether `b` is the same necklace as `a` with the clasp moved.',
    limits: ['1 ≤ a.length, b.length ≤ 50,000', 'Lowercase English letters only'],
    sig: 'sameNecklace(a: string, b: string) -> bool',
    samples: [[['abcde', 'cdeab']], [['abcde', 'abced']]],
    edges: [
      ['a', 'a'],
      ['a', 'aa'],
      ['aab', 'aba'],
    ],
    random: (r, n) => {
      const s = r.text(one(n), 'ab');
      const i = r.int(0, s.length);
      return [s, r.int(0, 2) ? s.slice(i) + s.slice(0, i) : r.text(one(n), 'ab')];
    },
    scale: (n) => [`${'ab'.repeat((n >> 1) - 1)}ac`, `ac${'ab'.repeat((n >> 1) - 1)}`],
    maxN: 50_000,
    solve: (a, b) => a.length === b.length && (a + a).includes(b),
    brute: (a, b) =>
      a.length === b.length && [...a].some((_, i) => a.slice(i) + a.slice(0, i) === b),
    hints: [
      'Write the first necklace twice in a row. What do you see?',
      'Every possible clasp position appears inside it.',
      'Check the lengths match, then search for `b` in `a + a`.',
    ],
    approach:
      '`a + a` contains every rotation of `a`. The length check matters, or a short piece would pass. A library search is fast in practice, and KMP guarantees linear time.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Clock face numerals',
    level: 'Easy',
    pattern: strings,
    say: 'Convert a Roman numeral to a number. Symbols are `I` 1, `V` 5, `X` 10, `L` 50, `C` 100, `D` 500 and `M` 1000. A smaller symbol before a larger one is subtracted, as in `IV` for 4.',
    limits: ['The numeral is valid and between 1 and 3,999'],
    sig: 'fromRoman(numeral: string) -> int',
    samples: [[['LVIII']], [['MCMXCIV']]],
    edges: [['I'], ['IV'], ['MMMCMXCIX']],
    random: (r) => [roman(r.int(1, 3999))],
    scale: (n) => [roman(3000 + n)],
    maxN: 15,
    solve: (s) => {
      const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let t = 0;
      for (let i = 0; i < s.length; i++) t += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
      return t;
    },
    brute: (s) => seq(4000, (i) => i).find((n) => plainRoman(n) === s),
    hints: [
      'Add up the symbols of IX. How far off are you?',
      'When is a symbol subtracted? What do you need to look at?',
      'Compare each symbol with the next one. Smaller means subtract, otherwise add.',
    ],
    approach:
      'One look at the next symbol tells you the sign. The last symbol has nothing after it, so it is always added.',
    cost: ['O(1)', 'O(1)'],
  }),
  problem({
    title: 'Carve the year',
    level: 'Medium',
    pattern: strings,
    say: 'Convert a year to a Roman numeral, using the subtracting forms `IV`, `IX`, `XL`, `XC`, `CD` and `CM`.',
    limits: ['1 ≤ year ≤ 3,999'],
    sig: 'toRoman(year: int) -> string',
    samples: [[[2026]], [[49], 'XLIX, not IL.']],
    edges: [[1], [4], [3999]],
    random: (r) => [r.int(1, 3999)],
    scale: (n) => [3800 + n],
    maxN: 99,
    solve: roman,
    brute: plainRoman,
    hints: [
      'How would you make change for an amount with coins?',
      'Take the largest symbol that fits, again and again.',
      'Treat the six subtracting forms as symbols of their own: 900 is CM, 400 is CD and so on.',
    ],
    approach:
      'With thirteen values from 1000 down to 1, including the subtracting pairs, always taking the largest that fits gives the correct numeral.',
    cost: ['O(1)', 'O(1)'],
  }),
  problem({
    title: 'Zigzag lights',
    level: 'Medium',
    pattern: strings,
    say: 'Letters light up on a sign going down `rows` rows, then diagonally back up, then down again. Return the letters read row by row.\n\nFor `PAYPALISHIRING` on 3 rows:\n\n```\nP   A   H   N\nA P L S I I G\nY   I   R\n```',
    limits: ['1 ≤ text.length ≤ 100,000', '1 ≤ rows ≤ 1,000', 'Uppercase English letters only'],
    sig: 'zigzagLights(text: string, rows: int) -> string',
    samples: [[['PAYPALISHIRING', 3]], [['ABCD', 1]]],
    edges: [
      ['A', 5],
      ['AB', 1],
      ['ABCDE', 2],
    ],
    random: (r, n) => [r.text(one(n), 'ABCDEF'), r.int(1, 5)],
    scale: (n) => ['ABCDEFGH'.repeat(n >> 3), 500],
    maxN: 100_000,
    solve: (s, k) => {
      if (k === 1) return s;
      const rows = seq(k, () => []);
      let r = 0;
      let d = -1;
      for (const c of s) {
        rows[r].push(c);
        if (r === 0 || r === k - 1) d = -d;
        r += d;
      }
      return rows.flat().join('');
    },
    brute: (s, k) => {
      const p = Math.max(1, 2 * k - 2);
      const row = (i) => Math.min(i % p, p - (i % p));
      return [...s]
        .map((c, i) => [k === 1 ? 0 : row(i), i, c])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map((x) => x[2])
        .join('');
    },
    hints: [
      'You do not need the empty spaces. What do you need for each letter?',
      'Only its row. How does the row change from letter to letter?',
      'Keep a list per row and a direction. Turn around at the top and the bottom. One row is a special case.',
    ],
    approach:
      'Follow the row number up and down and drop each letter into its row. Joining the rows gives the answer. With one row there is nowhere to turn, so return the text unchanged.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Repeating ringtone',
    level: 'Easy',
    pattern: strings,
    say: 'Return whether `tune` is some shorter piece repeated two or more times.',
    limits: ['1 ≤ tune.length ≤ 50,000', 'Lowercase English letters only'],
    sig: 'isRepeating(tune: string) -> bool',
    samples: [[['abab']], [['aba']]],
    edges: [['a'], ['aa'], ['abaababaab']],
    random: (r, n) => {
      const s = r.text(1 + (n >> 2), 'ab');
      return [r.int(0, 1) ? s.repeat(r.int(1, 3)) : r.text(one(n), 'ab')];
    },
    scale: (n) => [`${'a'.repeat(n - 1)}b`],
    maxN: 50_000,
    solve: (s) => {
      const f = [0];
      for (let i = 1, k = 0; i < s.length; i++) {
        while (k && s[i] !== s[k]) k = f[k - 1];
        if (s[i] === s[k]) k++;
        f[i] = k;
      }
      const b = f.at(-1);
      return b > 0 && s.length % (s.length - b) === 0;
    },
    brute: (s) =>
      seq(s.length, (i) => i).some(
        (k) => k > 0 && s.length % k === 0 && s.slice(0, k).repeat(s.length / k) === s,
      ),
    hints: [
      'How long can the piece be?',
      'Its length must divide the length of the tune.',
      'Try each divisor. Or check whether the tune appears inside `tune + tune` with the first and last letters removed.',
    ],
    approach:
      'A number has few divisors, so testing each one is fast. The neat version: a repeating tune equals one of its own rotations, so it shows up in the middle of `tune + tune`. KMP prefix lengths prove it in linear time.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Find the lyric',
    level: 'Medium',
    pattern: strings,
    say: 'Return the first position where `lyric` appears in `song`, or −1 if it never does. Write the search yourself instead of calling a library.',
    limits: ['1 ≤ song.length, lyric.length ≤ 100,000', 'Lowercase English letters only'],
    sig: 'findLyric(song: string, lyric: string) -> int',
    samples: [[['sadbutsad', 'sad']], [['hello', 'yo']]],
    edges: [
      ['a', 'a'],
      ['a', 'ab'],
      ['aaab', 'ab'],
      ['ababac', 'abac'],
    ],
    random: (r, n) => [r.text(one(n), 'ab'), r.text(r.int(1, 4), 'ab')],
    scale: (n) => ['a'.repeat(n), `${'a'.repeat(n >> 1)}b`],
    maxN: 100_000,
    solve: (s, p) => {
      const f = [0];
      for (let i = 1, k = 0; i < p.length; i++) {
        while (k && p[i] !== p[k]) k = f[k - 1];
        if (p[i] === p[k]) k++;
        f[i] = k;
      }
      for (let i = 0, k = 0; i < s.length; i++) {
        while (k && s[i] !== p[k]) k = f[k - 1];
        if (s[i] === p[k]) k++;
        if (k === p.length) return i - k + 1;
      }
      return -1;
    },
    brute: (s, p) => seq(s.length, (i) => i).find((i) => s.slice(i, i + p.length) === p) ?? -1,
    hints: [
      'Trying every position is slow for `aaaa…ab`. What work is repeated?',
      'After a mismatch, part of what you matched may already be the start of another match.',
      'For each prefix of the lyric, find the longest start that is also its end. On a mismatch, fall back to that length instead of starting over.',
    ],
    approach:
      'KMP never moves backwards in the song. A table built from the lyric says how much of a failed match can be kept. A rolling hash is an easier alternative with a tiny chance of collisions.',
    cost: ['O(n + m)', 'O(m)'],
  }),
  problem({
    title: 'Which app is newer',
    level: 'Medium',
    pattern: strings,
    say: 'Compare two version numbers such as `1.02` and `1.2.0`. Return 1 if `a` is newer, −1 if `b` is newer and 0 if they are equal. Missing parts count as 0 and leading zeros are ignored.',
    limits: [
      '1 ≤ length of each ≤ 500',
      'Digits and single dots',
      'Each part fits in a 32-bit integer',
    ],
    sig: 'compareVersions(a: string, b: string) -> int',
    samples: [[['1.2', '1.10'], '10 is larger than 2.'], [['1.01', '1.001']], [['1.0.0.1', '1']]],
    edges: [
      ['0', '0.0'],
      ['2', '1.9'],
    ],
    random: (r) => [
      seq(r.int(1, 4), () => (r.int(0, 2) ? '' : '0') + r.int(0, 2)).join('.'),
      seq(r.int(1, 4), () => r.int(0, 2)).join('.'),
    ],
    scale: (n) => [new Array(n >> 1).fill('1').join('.'), new Array(n >> 1).fill('1').join('.')],
    maxN: 500,
    solve: (a, b) => {
      const x = a.split('.').map(Number);
      const y = b.split('.').map(Number);
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (x[i] ?? 0) - (y[i] ?? 0);
        if (d) return d > 0 ? 1 : -1;
      }
      return 0;
    },
    brute: (a, b) => {
      const key = (s) => {
        const p = s.split('.');
        return seq(300, (i) => (p[i] ?? '').padStart(12, '0')).join('');
      };
      const [x, y] = [key(a), key(b)];
      return x > y ? 1 : x < y ? -1 : 0;
    },
    hints: [
      'Why does comparing the text directly fail for 1.2 and 1.10?',
      'Compare part by part, as numbers.',
      'Go up to the longer length and treat missing parts as 0.',
    ],
    approach:
      'Split on dots and compare numbers position by position. The first difference decides. Padding with zeros makes `1` equal to `1.0`.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Adding switches',
    level: 'Easy',
    pattern: strings,
    say: 'Two binary numbers are written as text. Return their sum as binary text. They can be far too long for a normal number type.',
    limits: ['1 ≤ length of each ≤ 100,000', 'No leading zeros, except for 0'],
    sig: 'addBinary(a: string, b: string) -> string',
    samples: [[['11', '1']], [['1010', '1011']]],
    edges: [
      ['0', '0'],
      ['1', '111'],
    ],
    random: (r, n) => [`1${r.text(Math.min(n, 160), '01')}`, `1${r.text(r.int(0, n), '01')}`],
    scale: (n) => ['1'.repeat(n), '1'],
    maxN: 100_000,
    solve: (a, b) => {
      const out = [];
      let c = 0;
      for (let i = a.length - 1, j = b.length - 1; i >= 0 || j >= 0 || c; i--, j--) {
        c += (a[i] === '1' ? 1 : 0) + (b[j] === '1' ? 1 : 0);
        out.push(c & 1);
        c >>= 1;
      }
      return out.reverse().join('');
    },
    brute: (a, b) => (BigInt(`0b${a}`) + BigInt(`0b${b}`)).toString(2),
    hints: [
      'Do it on paper, from the right.',
      'What are the possible totals in one column, with the carry?',
      'Between 0 and 3. Write total mod 2 and carry total / 2. Keep going while there is a carry.',
    ],
    approach:
      'Ordinary column addition in base 2. Collect the digits in reverse and flip them at the end, because adding to the front of a string each time is quadratic.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Printer margins',
    level: 'Hard',
    pattern: strings,
    say: 'Print words in lines exactly `width` characters wide. Fit as many words as you can on each line. Spread spaces as evenly as possible, giving extra ones to the gaps on the **left**. The last line, and any line with one word, is left-aligned and padded with spaces.',
    limits: [
      '1 ≤ words.length ≤ 5,000',
      '1 ≤ words[i].length ≤ width ≤ 100',
      'Lowercase English letters only',
    ],
    sig: 'printLines(words: string[], width: int) -> string[]',
    samples: [[[['this', 'is', 'an', 'example', 'of', 'text'], 12]]],
    edges: [
      [['a'], 1],
      [['a'], 3],
      [['a', 'b', 'c'], 5],
      [['aa', 'b', 'c'], 4],
    ],
    random: (r, n) => [seq(one(n), () => r.text(r.int(1, 4), letters.slice(0, 4))), r.int(4, 12)],
    scale: (n) => [seq(n, (i) => letters.slice(0, 1 + (i % 7))), 40],
    maxN: 5000,
    solve: (w, k) => {
      const out = [];
      for (let i = 0; i < w.length; ) {
        let j = i;
        let len = 0;
        while (j < w.length && len + w[j].length + (j - i) <= k) len += w[j++].length;
        const gaps = j - i - 1;
        if (j === w.length || !gaps) out.push(w.slice(i, j).join(' ').padEnd(k));
        else {
          const s = k - len;
          out.push(
            w
              .slice(i, j)
              .map((x, g) =>
                g < gaps ? x + ' '.repeat(Math.floor(s / gaps) + (g < s % gaps ? 1 : 0)) : x,
              )
              .join(''),
          );
        }
        i = j;
      }
      return out;
    },
    brute: (w, k) => {
      const lines = [[]];
      for (const x of w) {
        if ([...lines.at(-1), x].join(' ').length > k) lines.push([]);
        lines.at(-1).push(x);
      }
      return lines.map((l, i) => {
        if (i === lines.length - 1 || l.length === 1) {
          let s = l.join(' ');
          while (s.length < k) s += ' ';
          return s;
        }
        const p = l.map((x, j) => (j < l.length - 1 ? `${x} ` : x));
        for (let g = 0; p.join('').length < k; g = (g + 1) % (l.length - 1)) p[g] += ' ';
        return p.join('');
      });
    },
    hints: [
      'Split it in two: which words go on a line, and how that line is spaced.',
      'With s spaces for g gaps, how many does each get, and how many are left over?',
      'Each gap gets s / g, and the first s mod g gaps get one more. Handle the last line and single words separately.',
    ],
    approach:
      'Take words while they fit with single spaces. Then share the spare spaces with a division and a remainder. Most mistakes come from the two left-aligned cases, so write those first.',
    cost: ['O(total letters)', 'O(width)'],
  }),
];
