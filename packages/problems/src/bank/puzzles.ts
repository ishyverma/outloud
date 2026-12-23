// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { byList, letters, noise, one, perms, seq, subsets, sum, up } from './kit.ts';

const greedy = 'Greedy';
const back = 'Backtracking';
const maths = 'Math and bits';
const uniq = (l) => [...new Map(l.map((x) => [x.join(), x])).values()];
const isPrime = (x) => x > 1 && seq(Math.floor(Math.sqrt(x)) - 1, (i) => i + 2).every((d) => x % d);

export default [
  problem({
    title: 'Round trip on one tank',
    level: 'Medium',
    pattern: greedy,
    say: 'Fuel stations form a circle. Station `i` gives `fuel[i]`, and driving to the next one uses `cost[i]`. Starting with an empty tank, return the smallest station number from which you can drive the full circle, or −1.',
    limits: ['1 ≤ fuel.length = cost.length ≤ 100,000', '0 ≤ fuel[i], cost[i] ≤ 10,000'],
    sig: 'roundTrip(fuel: int[], cost: int[]) -> int',
    samples: [
      [
        [
          [1, 2, 3, 4, 5],
          [3, 4, 5, 1, 2],
        ],
      ],
      [
        [
          [2, 3, 4],
          [3, 4, 3],
        ],
      ],
    ],
    edges: [
      [[1], [1]],
      [[0], [1]],
      [
        [0, 0],
        [0, 0],
      ],
    ],
    random: (r, n) => [r.ints(one(n), 0, 6), r.ints(one(n), 0, 5)],
    scale: (n) => [seq(n, (i) => (i === n - 1 ? 1 : 0)), seq(n, (i) => (i === 0 ? 1 : 0))],
    maxN: 100_000,
    solve: (f, c) => {
      let all = 0;
      let tank = 0;
      let s = 0;
      f.forEach((x, i) => {
        all += x - c[i];
        tank += x - c[i];
        if (tank < 0) {
          s = i + 1;
          tank = 0;
        }
      });
      return all < 0 ? -1 : s;
    },
    brute: (f, c) =>
      f.findIndex((_, s) => {
        let t = 0;
        return f.every((_, k) => {
          const i = (s + k) % f.length;
          t += f[i] - c[i];
          return t >= 0;
        });
      }),
    hints: [
      'If the total fuel is less than the total cost, what follows?',
      'It is impossible. Otherwise some start works. Suppose you start at A and run dry before B. Could a start between them work?',
      'No, because you would reach it with an empty tank at best. So after running dry, try the station after the failure.',
    ],
    approach:
      'Running dry between A and B rules out every start in that stretch, so jump past it. If the overall balance is not negative, the last candidate works.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Fair pocket money',
    level: 'Hard',
    pattern: greedy,
    say: 'Children sit in a row with a score each. Every child gets at least one coin, and a child with a higher score than a **neighbour** gets more coins than that neighbour. Return the fewest coins needed.',
    limits: [
      '1 ≤ scores.length ≤ 50,000',
      '0 ≤ scores[i] ≤ 20,000',
      'The answer fits in a 32-bit integer',
    ],
    sig: 'fairCoins(scores: int[]) -> int',
    samples: [
      [[[1, 0, 2]], '2, 1, 2.'],
      [[[1, 2, 2]], 'Equal scores have no rule, so 1, 2, 1.'],
    ],
    edges: [[[5]], [[3, 2, 1]], [[1, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 5)],
    scale: (n) => [seq(n, (i) => i % 20_000)],
    maxN: 50_000,
    solve: (a) => {
      const c = new Array(a.length).fill(1);
      for (let i = 1; i < a.length; i++) if (a[i] > a[i - 1]) c[i] = c[i - 1] + 1;
      for (let i = a.length - 2; i >= 0; i--)
        if (a[i] > a[i + 1]) c[i] = Math.max(c[i], c[i + 1] + 1);
      return sum(c);
    },
    brute: (a) => {
      const c = new Array(a.length).fill(1);
      for (let go = true; go; ) {
        go = false;
        a.forEach((x, i) => {
          for (const j of [i - 1, i + 1])
            if (x > a[j] && c[i] <= c[j]) {
              c[i] = c[j] + 1;
              go = true;
            }
        });
      }
      return sum(c);
    },
    hints: [
      'The rule looks both ways. Can you deal with one direction at a time?',
      'Go left to right looking only at left neighbours. Then?',
      'Go right to left looking only at right neighbours, and keep the larger of the two amounts.',
    ],
    approach:
      'Each pass gives the least that satisfies one side. Taking the larger amount satisfies both and is still the least possible.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Cut the bead string',
    level: 'Medium',
    pattern: greedy,
    say: 'Cut a string of beads into as many pieces as possible so that each colour appears in only **one** piece. Return the lengths of the pieces in order.',
    limits: ['1 ≤ beads.length ≤ 100,000', 'Lowercase English letters only'],
    sig: 'cutBeads(beads: string) -> int[]',
    samples: [[['ababcbacadefegdehijhklij']], [['eccbbbbdec']]],
    edges: [['a'], ['ab'], ['aba']],
    random: (r, n) => [r.text(one(n), letters.slice(0, r.int(2, 9)))],
    scale: (n) => [seq(n, (i) => letters[Math.floor((i * 26) / n)]).join('')],
    maxN: 100_000,
    solve: (s) => {
      const last = {};
      [...s].forEach((c, i) => {
        last[c] = i;
      });
      const out = [];
      let from = 0;
      let end = 0;
      for (let i = 0; i < s.length; i++) {
        end = Math.max(end, last[s[i]]);
        if (i === end) {
          out.push(i - from + 1);
          from = i + 1;
        }
      }
      return out;
    },
    brute: (s) => {
      const out = [];
      let from = 0;
      for (let i = 1; i <= s.length; i++)
        if (![...s.slice(from, i)].some((c) => s.slice(i).includes(c))) {
          out.push(i - from);
          from = i;
        }
      return out;
    },
    hints: [
      'The first piece contains the first bead. How far must it reach?',
      'At least to the last bead of that colour. What about the colours in between?',
      'Record the last position of each colour. Extend the end of the piece as you meet colours, and cut when you reach it.',
    ],
    approach:
      'A piece must stretch to the last appearance of every colour inside it. When the current position catches up with that end, cutting is safe, and cutting early gives the most pieces.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Runs of cards',
    level: 'Medium',
    pattern: greedy,
    say: 'Return whether all `cards` can be arranged into groups of exactly `size` consecutive numbers, such as 4, 5, 6.',
    limits: ['1 ≤ size ≤ cards.length ≤ 20,000', '0 ≤ cards[i] ≤ 1,000,000'],
    sig: 'canGroup(cards: int[], size: int) -> bool',
    samples: [[[[1, 2, 3, 6, 2, 3, 4, 7, 8], 3]], [[[1, 2, 3, 4], 3]]],
    edges: [
      [[1], 1],
      [[1, 1], 2],
      [[1, 2], 2],
    ],
    random: (r, n) => {
      const k = r.int(1, 3);
      const g = one(Math.floor(n / k));
      const a = seq(g, () => r.int(0, 5)).flatMap((x) => seq(k, (i) => x + i));
      if (r.int(0, 2) === 0) a[0] = r.int(0, 8);
      return [r.shuffle(a), k];
    },
    scale: (n) => [seq(n - (n % 4), (i) => i), 4],
    maxN: 20_000,
    solve: (a, k) => {
      if (a.length % k) return false;
      const c = new Map();
      for (const x of a) c.set(x, (c.get(x) ?? 0) + 1);
      for (const x of [...c.keys()].sort(up)) {
        const n = c.get(x);
        if (n)
          for (let i = 0; i < k; i++) {
            const m = (c.get(x + i) ?? 0) - n;
            if (m < 0) return false;
            c.set(x + i, m);
          }
      }
      return true;
    },
    brute: (a, k) => {
      const l = [...a].sort(up);
      while (l.length) {
        const x = l[0];
        for (let i = 0; i < k; i++) {
          const j = l.indexOf(x + i);
          if (j < 0) return false;
          l.splice(j, 1);
        }
      }
      return true;
    },
    hints: [
      'Look at the smallest card. What group can it be in?',
      'It must be the first of its group, so the rest of that group is decided.',
      'Count the cards. From the smallest up, if a card has n copies left, take n of each of the next `size` numbers. Fail if any run short.',
    ],
    approach:
      'The smallest card left has no choice, which makes the greedy method safe. First check that the number of cards divides evenly.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Everyone to the interview',
    level: 'Medium',
    pattern: greedy,
    say: 'Flying person `i` to city A costs `costs[i][0]`, and to city B `costs[i][1]`. Exactly half must go to each. Return the lowest total cost.',
    limits: ['2 ≤ costs.length ≤ 20,000, always even', '1 ≤ cost ≤ 10,000'],
    sig: 'flyEveryone(costs: int[][]) -> int',
    samples: [
      [
        [
          [
            [10, 20],
            [30, 200],
            [400, 50],
            [30, 20],
          ],
        ],
        '10 + 30 + 50 + 20.',
      ],
    ],
    edges: [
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
    random: (r, n) => [seq(2 * one(n >> 1), () => r.ints(2, 1, 20))],
    scale: (n) => [seq(n & ~1, (i) => [1 + noise(i, 10_000), 1 + noise(i * 3, 10_000)])],
    maxN: 20_000,
    solve: (a) => {
      a.sort((x, y) => x[0] - x[1] - y[0] + y[1]);
      return sum(a.map((x, i) => x[i < a.length / 2 ? 0 : 1]));
    },
    brute: (a) =>
      Math.min(
        ...subsets(a.map((_, i) => i))
          .filter((s) => s.length * 2 === a.length)
          .map((s) => sum(a.map((x, i) => x[s.includes(i) ? 0 : 1]))),
      ),
    hints: [
      'Send everyone to B first. What does it cost to move one person to A?',
      'The difference A − B, which may be a saving.',
      'Sort by that difference. The first half goes to A.',
    ],
    approach:
      'Only the difference between the two prices matters. The half with the smallest A − B gains the most, or loses the least, by going to A.',
    cost: ['O(n log n)', 'O(1)'],
  }),
  problem({
    title: 'Tallest first photo',
    level: 'Medium',
    pattern: greedy,
    say: 'People lined up, then scattered. Each remembers `[height, ahead]`, where `ahead` is how many people of the **same height or taller** stood in front. Rebuild the line.',
    limits: ['1 ≤ people.length ≤ 2,000', '1 ≤ height ≤ 1,000,000', 'A valid line always exists'],
    sig: 'rebuildLine(people: int[][]) -> int[][]',
    samples: [
      [
        [
          [
            [7, 0],
            [4, 4],
            [7, 1],
            [5, 0],
            [6, 1],
            [5, 2],
          ],
        ],
      ],
    ],
    edges: [
      [[[5, 0]]],
      [
        [
          [5, 1],
          [5, 0],
        ],
      ],
    ],
    random: (r, n) => {
      const h = r.ints(Math.min(one(n), r.int(1, 7)), 1, 6);
      return [r.shuffle(h.map((x, i) => [x, h.slice(0, i).filter((y) => y >= x).length]))];
    },
    scale: (n) => [seq(n, (i) => [n - i, 0])],
    maxN: 2000,
    growth: 2,
    solve: (p) => {
      const out = [];
      for (const x of p.sort((a, b) => b[0] - a[0] || a[1] - b[1])) out.splice(x[1], 0, x);
      return out;
    },
    brute: (p) =>
      perms(p).find((l) =>
        l.every(([h, k], i) => l.slice(0, i).filter((x) => x[0] >= h).length === k),
      ),
    hints: [
      'Who does not care where the short people stand?',
      'Tall people. They only count others who are at least as tall. So who should you place first?',
      'Place the tallest first. For equal heights, smaller `ahead` first. Insert each person at position `ahead`.',
    ],
    approach:
      "When a person is inserted, everyone already there is at least as tall, so `ahead` is exactly their position. Shorter people added later do not change anyone's count.",
    cost: ['O(n²)', 'O(n)'],
  }),
  problem({
    title: 'Biggest number on the fridge',
    level: 'Medium',
    pattern: greedy,
    say: 'Put number magnets in a row to make the largest possible number. Return it as text, without extra leading zeros.',
    limits: ['1 ≤ magnets.length ≤ 5,000', '0 ≤ magnets[i] ≤ 1,000,000,000'],
    sig: 'biggestNumber(magnets: int[]) -> string',
    samples: [[[[3, 30, 34, 5, 9]]], [[[10, 2]]]],
    edges: [[[0, 0]], [[1]], [[12, 121]]],
    random: (r, n) => [r.ints(Math.min(one(n), r.int(1, 6)), 0, 130)],
    scale: (n) => [seq(n, (i) => noise(i, 1_000_000))],
    maxN: 5000,
    solve: (a) => {
      const s = a
        .map(String)
        .sort((x, y) => (x + y < y + x ? 1 : x + y > y + x ? -1 : 0))
        .join('');
      return s[0] === '0' ? '0' : s;
    },
    brute: (a) =>
      String(
        perms(a.map(String))
          .map((p) => BigInt(p.join('')))
          .sort((x, y) => (x < y ? 1 : -1))[0],
      ),
    hints: [
      'Sorting by size puts 30 before 3, which is worse. How should you compare two magnets?',
      'Try both orders and see which is larger.',
      'Sort so that x comes before y when x + y, joined as text, is larger than y + x. If the result starts with 0, return just 0.',
    ],
    approach:
      'The right order between two magnets depends only on those two, so it works as a sorting rule. Joined texts have equal length, so comparing them as text is safe.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'Brackets with jokers',
    level: 'Medium',
    pattern: greedy,
    say: 'A joker `*` can be `(`, `)` or nothing. Return whether the text can be made correctly matched.',
    limits: ['1 ≤ text.length ≤ 100,000', 'Only (, ) and *'],
    sig: 'jokerBrackets(text: string) -> bool',
    samples: [[['(*))']], [['*(']]],
    edges: [['*'], ['('], ['(*)'], [')*']],
    random: (r, n) => [r.text(one(n), '()*')],
    scale: (n) => ['('.repeat(n >> 1) + '*'.repeat(n >> 1)],
    maxN: 100_000,
    solve: (s) => {
      let lo = 0;
      let hi = 0;
      for (const c of s) {
        lo += c === '(' ? 1 : -1;
        hi += c === ')' ? -1 : 1;
        if (hi < 0) return false;
        lo = Math.max(lo, 0);
      }
      return lo === 0;
    },
    brute: (s) => {
      const go = (i, d) =>
        d >= 0 &&
        (i === s.length
          ? d === 0
          : s[i] === '('
            ? go(i + 1, d + 1)
            : s[i] === ')'
              ? go(i + 1, d - 1)
              : go(i + 1, d + 1) || go(i + 1, d - 1) || go(i + 1, d));
      return go(0, 0);
    },
    hints: [
      'Without jokers you count open brackets. What does a joker do to that count?',
      'It becomes a range of possible counts.',
      'Track the lowest and highest possible count. Fail if the highest goes below 0. Never let the lowest go below 0. At the end, the lowest must be 0.',
    ],
    approach:
      'Every count between the lowest and the highest is possible, so two numbers stand for all the choices. Raising the lowest to 0 means not using a joker as a closing bracket when nothing is open.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Every pizza',
    level: 'Medium',
    pattern: back,
    say: 'Toppings are different numbers. Return **every** selection you could order, including none. Sort each selection in increasing order, and list the selections in dictionary order, so a shorter one comes before its extensions.',
    limits: ['1 ≤ toppings.length ≤ 12', '−100 ≤ toppings[i] ≤ 100, all different'],
    sig: 'everyPizza(toppings: int[]) -> int[][]',
    samples: [[[[1, 2, 3]]]],
    edges: [[[0]], [[2, 1]]],
    random: (r, n) => [r.shuffle(seq(9, (i) => i - 4)).slice(0, Math.min(one(n), 7))],
    scale: (n) => [seq(n, (i) => i)],
    maxN: 12,
    solve: (a) => {
      a.sort(up);
      const out = [];
      const go = (i, cur) => {
        out.push([...cur]);
        for (let j = i; j < a.length; j++) {
          cur.push(a[j]);
          go(j + 1, cur);
          cur.pop();
        }
      };
      go(0, []);
      return out;
    },
    brute: (a) => subsets([...a].sort(up)).sort(byList),
    hints: [
      'How many selections are there for n toppings? Why?',
      '2ⁿ, because each topping is in or out. Now, in what order should you build them?',
      'Record the current selection, then add each later topping in turn, recurse, and take it off again.',
    ],
    approach:
      'Record first and then extend, which gives dictionary order for free. Adding only later toppings avoids building the same set twice. Copy the list when recording, since it keeps changing.',
    cost: ['O(n · 2ⁿ)', 'O(n)'],
  }),
  problem({
    title: 'Every seating',
    level: 'Medium',
    pattern: back,
    say: 'Return every order in which guests with different numbers can sit in a row, listed in dictionary order.',
    limits: ['1 ≤ guests.length ≤ 7', '−10 ≤ guests[i] ≤ 10, all different'],
    sig: 'everySeating(guests: int[]) -> int[][]',
    samples: [[[[2, 1, 3]]]],
    edges: [[[1]], [[0, -1]]],
    random: (r, n) => [r.shuffle(seq(8, (i) => i - 3)).slice(0, Math.min(one(n), 5))],
    scale: (n) => [seq(n, (i) => i)],
    maxN: 7,
    solve: (a) => {
      a.sort(up);
      const out = [];
      const used = a.map(() => false);
      const go = (cur) => {
        if (cur.length === a.length) out.push([...cur]);
        else
          a.forEach((x, i) => {
            if (used[i]) return;
            used[i] = true;
            cur.push(x);
            go(cur);
            cur.pop();
            used[i] = false;
          });
      };
      go([]);
      return out;
    },
    brute: (a) => perms(a).sort(byList),
    hints: [
      'Who can sit in the first seat? And after that choice?',
      'Anyone, and then the same problem with the guests left.',
      'Keep a used mark for each guest. Seat one, recurse, then undo both the seat and the mark.',
    ],
    approach:
      'Choose, explore, undo. Starting from sorted guests produces dictionary order. Forgetting to undo the mark is the classic mistake.',
    cost: ['O(n · n!)', 'O(n)'],
  }),
  problem({
    title: 'Exact change menus',
    level: 'Medium',
    pattern: back,
    say: 'Each dish can be ordered any number of times. Return every order whose prices add up to exactly `money`. Sort prices inside an order, and list the orders in dictionary order.',
    limits: ['1 ≤ prices.length ≤ 15, all different', '2 ≤ prices[i] ≤ 40', '1 ≤ money ≤ 40'],
    sig: 'exactMenus(prices: int[], money: int) -> int[][]',
    samples: [[[[2, 3, 6, 7], 7]], [[[2], 3]]],
    edges: [
      [[2], 2],
      [[3, 2], 6],
    ],
    random: (r) => [r.shuffle(seq(8, (i) => i + 2)).slice(0, r.int(1, 4)), r.int(1, 14)],
    scale: (n) => [seq(8, (i) => i + 2), Math.max(1, n)],
    maxN: 30,
    solve: (a, t) => {
      a.sort(up);
      const out = [];
      const go = (i, left, cur) => {
        if (!left) out.push([...cur]);
        for (let j = i; j < a.length && a[j] <= left; j++) {
          cur.push(a[j]);
          go(j, left - a[j], cur);
          cur.pop();
        }
      };
      go(0, t, []);
      return out;
    },
    brute: (a, t) => {
      const go = (left) =>
        left === 0
          ? [[]]
          : left < 0
            ? []
            : a.flatMap((x) => go(left - x).map((r) => [...r, x].sort(up)));
      return uniq(go(t)).sort(byList);
    },
    hints: [
      '2 + 3 and 3 + 2 are the same order of food. How do you build it only once?',
      'Never go back to a cheaper dish.',
      'From the current dish on, add a price, recurse with the same position allowed, and undo. Stop when a price is more than the money left.',
    ],
    approach:
      'Passing the position forward keeps prices in order and avoids repeats. Reusing the same position allows a dish again. Sorting lets you stop the loop early.',
    cost: ['Exponential in money', 'O(money)'],
  }),
  problem({
    title: 'Old phone names',
    level: 'Medium',
    pattern: back,
    say: 'On an old phone, 2 is `abc`, 3 `def`, 4 `ghi`, 5 `jkl`, 6 `mno`, 7 `pqrs`, 8 `tuv` and 9 `wxyz`. Return every text that `digits` could spell, in alphabetical order.',
    limits: ['1 ≤ digits.length ≤ 6', 'Digits 2 to 9'],
    sig: 'phoneNames(digits: string) -> string[]',
    samples: [[['23']]],
    edges: [['7'], ['99']],
    random: (r, n) => [r.text(Math.min(one(n), 4), '23456789')],
    scale: (n) => ['7'.repeat(n)],
    maxN: 6,
    solve: (d) => {
      const k = ['abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
      const out = [];
      const go = (i, cur) => {
        if (i === d.length) out.push(cur);
        else for (const c of k[d[i] - 2]) go(i + 1, cur + c);
      };
      go(0, '');
      return out;
    },
    brute: (d) => {
      const key = (c) => '22233344455566677778889999'['abcdefghijklmnopqrstuvwxyz'.indexOf(c)];
      let l = [''];
      for (const x of d)
        l = l.flatMap((s) => [...letters].filter((c) => key(c) === x).map((c) => s + c));
      return l.sort();
    },
    hints: [
      'If you had all texts for the first digits, how would you add one more digit?',
      'Put each of its letters after each text.',
      'Write a function that takes a position and the text so far. At the end, save it. Otherwise try each letter of that digit.',
    ],
    approach:
      'One level of recursion for each digit and one branch for each letter. Trying letters in order gives alphabetical results.',
    cost: ['O(n · 4ⁿ)', 'O(n)'],
  }),
  problem({
    title: 'All tidy brackets',
    level: 'Medium',
    pattern: back,
    say: 'Return every correctly matched text made of `pairs` pairs of brackets, in dictionary order, where `(` comes before `)`.',
    limits: ['1 ≤ pairs ≤ 9'],
    sig: 'allTidy(pairs: int) -> string[]',
    samples: [[[2]], [[3]]],
    edges: [[1], [4]],
    random: (r) => [r.int(1, 5)],
    scale: (n) => [n],
    maxN: 9,
    solve: (n) => {
      const out = [];
      const go = (s, o, c) => {
        if (s.length === 2 * n) out.push(s);
        if (o < n) go(`${s}(`, o + 1, c);
        if (c < o) go(`${s})`, o, c + 1);
      };
      go('', 0, 0);
      return out;
    },
    brute: (n) =>
      seq(4 ** n, (m) =>
        m
          .toString(2)
          .padStart(2 * n, '0')
          .replace(/0/g, '(')
          .replace(/1/g, ')'),
      ).filter((s) => {
        let d = 0;
        for (const c of s) {
          d += c === '(' ? 1 : -1;
          if (d < 0) return false;
        }
        return !d;
      }),
    hints: [
      'Most random texts are wrong. Can you avoid ever building a wrong one?',
      'When may you add an opening bracket? And a closing one?',
      'Open if fewer than `pairs` are open so far. Close only if there are more opened than closed.',
    ],
    approach:
      'Two rules keep every partial text valid, so there are no dead ends. Trying `(` first gives dictionary order.',
    cost: ['O(4ⁿ / √n)', 'O(n)'],
  }),
  problem({
    title: 'Peaceful towers',
    level: 'Hard',
    pattern: back,
    say: 'Return how many ways there are to place `n` queens on an `n` by `n` board so that no two share a row, a column or a diagonal.',
    limits: ['1 ≤ n ≤ 9'],
    sig: 'peacefulQueens(n: int) -> int',
    samples: [[[4]], [[1]]],
    edges: [[2], [3], [6]],
    random: (r) => [r.int(1, 7)],
    scale: (n) => [n],
    maxN: 9,
    solve: (n) => {
      const full = (1 << n) - 1;
      const go = (c, l, r) => {
        if (c === full) return 1;
        let k = 0;
        for (let free = full & ~(c | l | r); free; ) {
          const b = free & -free;
          free -= b;
          k += go(c | b, ((l | b) << 1) & full, (r | b) >> 1);
        }
        return k;
      };
      return go(0, 0, 0);
    },
    brute: (n) =>
      perms(seq(n, (i) => i)).filter((p) =>
        p.every((c, i) => p.every((d, j) => i >= j || Math.abs(c - d) !== j - i)),
      ).length,
    hints: [
      'Each row holds exactly one queen, so go row by row. What must you check?',
      'The column and both diagonals. What do cells on one diagonal have in common?',
      'row − column is the same on one kind and row + column on the other. Keep three sets, add, recurse and remove.',
    ],
    approach:
      'Place one queen in each row and remember the used columns and diagonals, so each check is constant time. Three numbers used as bit sets make it faster still.',
    cost: ['O(n!)', 'O(n)'],
  }),
  problem({
    title: 'Word in the letter grid',
    level: 'Medium',
    pattern: back,
    say: 'Return whether `word` can be traced through neighbouring cells, sharing an edge, without using a cell twice. Each row of the grid is given as text.',
    limits: ['1 ≤ rows, columns ≤ 6', '1 ≤ word.length ≤ 12', 'English letters'],
    sig: 'traceWord(grid: string[], word: string) -> bool',
    samples: [[[['ABCE', 'SFCS', 'ADEE'], 'ABCCED']], [[['ABCE', 'SFCS', 'ADEE'], 'ABCB']]],
    edges: [
      [['a'], 'a'],
      [['a'], 'aa'],
      [['ab', 'cd'], 'abdc'],
    ],
    random: (r, n) => {
      const w = r.int(1, 4);
      return [seq(Math.min(4, one(n)), () => r.text(w, 'ab')), r.text(r.int(1, 5), 'ab')];
    },
    scale: (n) => [seq(n, () => 'a'.repeat(n)), `${'a'.repeat(7)}b`],
    maxN: 6,
    solve: (g, w) => {
      const m = g.map((s) => [...s]);
      const go = (i, j, k) => {
        if (m[i]?.[j] !== w[k]) return false;
        if (k === w.length - 1) return true;
        m[i][j] = '';
        const ok =
          go(i + 1, j, k + 1) || go(i - 1, j, k + 1) || go(i, j + 1, k + 1) || go(i, j - 1, k + 1);
        m[i][j] = w[k];
        return ok;
      };
      return m.some((r, i) => r.some((_, j) => go(i, j, 0)));
    },
    brute: (g, w) => {
      let p = g.flatMap((s, i) => [...s].flatMap((c, j) => (c === w[0] ? [[[i, j]]] : [])));
      for (const c of w.slice(1))
        p = p.flatMap((q) => {
          const [i, j] = q.at(-1);
          return [
            [i + 1, j],
            [i - 1, j],
            [i, j + 1],
            [i, j - 1],
          ]
            .filter(([a, b]) => g[a]?.[b] === c && !q.some(([x, y]) => x === a && y === b))
            .map((x) => [...q, x]);
        });
      return p.length > 0;
    },
    hints: [
      'Where can the word start?',
      'At any cell with its first letter. How do you avoid using a cell twice?',
      'Blank out the cell while you explore from it, and put the letter back when you return.',
    ],
    approach:
      'Search depth-first from every start. Marking the cell itself saves a visited set. Restoring it is essential, because other routes may need that cell.',
    cost: ['O(cells · 3ᴸ)', 'O(L)'],
  }),
  problem({
    title: 'Equal suitcases',
    level: 'Medium',
    pattern: back,
    say: 'Return whether all items can be packed into `cases` suitcases of exactly the same total weight.',
    limits: ['1 ≤ cases ≤ items.length ≤ 14', '1 ≤ items[i] ≤ 1,000'],
    sig: 'equalSuitcases(items: int[], cases: int) -> bool',
    samples: [[[[4, 3, 2, 3, 5, 2, 1], 4], '5, 1+4, 2+3 and 2+3.'], [[[1, 2, 3, 4], 3]]],
    edges: [
      [[1], 1],
      [[2, 2, 2], 3],
      [[1, 1, 2], 2],
    ],
    random: (r, n) => {
      const a = r.ints(Math.min(one(n), 8), 1, 5);
      return [a, r.int(1, Math.min(a.length, 3))];
    },
    scale: (n) => [new Array(n).fill(3), Math.max(1, n >> 1)],
    maxN: 14,
    solve: (a, k) => {
      const t = sum(a);
      if (t % k) return false;
      const cap = t / k;
      const room = new Array(1 << a.length).fill(-1);
      room[0] = 0;
      for (let m = 0; m < room.length; m++)
        if (room[m] >= 0)
          a.forEach((x, i) => {
            if (!((m >> i) & 1) && room[m] + x <= cap) room[m | (1 << i)] = (room[m] + x) % cap;
          });
      return room.at(-1) === 0;
    },
    brute: (a, k) => {
      const go = (i, b) =>
        i === a.length
          ? new Set(b).size === 1
          : b.some((_, j) =>
              go(
                i + 1,
                b.map((x, q) => (q === j ? x + a[i] : x)),
              ),
            );
      return go(0, new Array(k).fill(0));
    },
    hints: [
      'How heavy must each suitcase be?',
      'The total divided by `cases`, so it must divide evenly. In what order should you pack?',
      'Heaviest items first. Try each in every suitcase with room, and undo. Skip a suitcase that weighs the same as one you already tried.',
    ],
    approach:
      'Backtracking with two cuts: big items first, and never the same situation twice. Alternatively, fill suitcases one after another and remember the result for each set of used items as bits.',
    cost: ['O(n · 2ⁿ)', 'O(2ⁿ)'],
  }),
  problem({
    title: 'Mirror pieces',
    level: 'Medium',
    pattern: back,
    say: 'Cut `text` into pieces that each read the same in both directions. Return how many different ways there are to cut it.',
    limits: ['1 ≤ text.length ≤ 25', 'Lowercase English letters only'],
    sig: 'mirrorPieces(text: string) -> int',
    samples: [[['aab'], 'a a b, and aa b.']],
    edges: [['a'], ['aba'], ['aaaa']],
    random: (r, n) => [r.text(Math.min(one(n), 12), 'ab')],
    scale: (n) => ['a'.repeat(n)],
    maxN: 25,
    solve: (s) => {
      const d = [1];
      for (let j = 1; j <= s.length; j++) {
        d[j] = 0;
        for (let i = 0; i < j; i++) {
          let l = i;
          let r = j - 1;
          while (l < r && s[l] === s[r]) {
            l++;
            r--;
          }
          if (l >= r) d[j] += d[i];
        }
      }
      return d.at(-1);
    },
    brute: (s) =>
      seq(2 ** (s.length - 1), (m) => {
        const p = [''];
        [...s].forEach((c, i) => {
          p[p.length - 1] += c;
          if ((m >> i) & 1) p.push('');
        });
        return p;
      }).filter((p) => p.every((x) => x === [...x].reverse().join(''))).length,
    hints: [
      'What can the first piece be?',
      'Any start of the text that is a mirror. Then the same question for the rest.',
      'Recurse on what remains. Since the rest is described by its position alone, save the answer for each position.',
    ],
    approach:
      'Backtracking lists all the ways. To only count them, save the count for each starting position, because the number of ways for the rest does not depend on how you got there.',
    cost: ['O(n³)', 'O(n)'],
  }),
  problem({
    title: 'The odd sock out',
    level: 'Easy',
    pattern: maths,
    say: 'Every sock number appears twice, except one that appears once. The list is **not** sorted. Return the single one using constant extra memory.',
    limits: ['1 ≤ socks.length ≤ 100,001, always odd', '−1,000,000 ≤ socks[i] ≤ 1,000,000'],
    sig: 'oddSock(socks: int[]) -> int',
    samples: [[[[4, 1, 2, 1, 2]]]],
    edges: [[[1]], [[-1, 0, 0]], [[0, 5, 5]]],
    random: (r, n) => {
      const a = r.shuffle(seq(200, (i) => i - 100)).slice(0, 1 + (n >> 1));
      return [r.shuffle(a.flatMap((x, i) => (i ? [x, x] : [x])))];
    },
    scale: (n) => [seq(n | 1, (i) => i >> 1)],
    maxN: 100_001,
    solve: (a) => a.reduce((x, y) => x ^ y, 0),
    brute: (a) => a.find((x) => a.filter((y) => y === x).length === 1),
    hints: [
      'A set works but needs memory. Is there an operation that cancels equal numbers?',
      'XOR: x ^ x is 0, and x ^ 0 is x.',
      'XOR everything together. The pairs cancel, whatever the order.',
    ],
    approach:
      'XOR does not care about order and cancels equal values, so only the single one remains.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Two odd socks',
    level: 'Medium',
    pattern: maths,
    say: 'Now exactly **two** different socks appear once, and all others twice. Return those two, smaller first, using constant extra memory.',
    limits: ['2 ≤ socks.length ≤ 100,000', '−1,000,000 ≤ socks[i] ≤ 1,000,000'],
    sig: 'twoOddSocks(socks: int[]) -> int[]',
    samples: [[[[1, 2, 1, 3, 2, 5]]]],
    edges: [[[0, 1]], [[-1, 0]], [[1, 1, 4, 6]]],
    random: (r, n) => {
      const a = r.shuffle(seq(200, (i) => i - 100)).slice(0, 2 + (n >> 1));
      return [r.shuffle(a.flatMap((x, i) => (i > 1 ? [x, x] : [x])))];
    },
    scale: (n) => [[-1, -2, ...seq(n - 2 - (n % 2), (i) => i >> 1)]],
    maxN: 100_000,
    solve: (a) => {
      const all = a.reduce((x, y) => x ^ y, 0);
      const bit = all & -all;
      let p = 0;
      for (const x of a) if (x & bit) p ^= x;
      return [p, p ^ all].sort(up);
    },
    brute: (a) => a.filter((x) => a.indexOf(x) === a.lastIndexOf(x)).sort(up),
    hints: [
      'XOR of everything gives the two answers mixed together. What does a 1 bit in it mean?',
      'The two numbers differ in that bit.',
      'Pick any such bit and split all socks by it. Each half then has one single sock, so XOR each half.',
    ],
    approach:
      'A bit where the two differ separates them, and every pair stays together on one side. That turns one hard problem into two easy ones. `x & −x` picks the lowest such bit.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Lights in binary',
    level: 'Easy',
    pattern: maths,
    say: 'A display shows a number in binary, with one light for each 1. Return how many lights are on for every number from 0 to `n`.',
    limits: ['0 ≤ n ≤ 100,000'],
    sig: 'binaryLights(n: int) -> int[]',
    samples: [[[5], '0, 1, 10, 11, 100, 101.']],
    edges: [[0], [1], [8]],
    random: (r, n) => [r.int(0, 2 * n + 1)],
    scale: (n) => [n],
    maxN: 100_000,
    solve: (n) => {
      const d = [0];
      for (let i = 1; i <= n; i++) d.push(d[i >> 1] + (i & 1));
      return d;
    },
    brute: (n) => seq(n + 1, (i) => i.toString(2).split('1').length - 1),
    hints: [
      'Counting each number alone repeats work. How is a number related to half of it?',
      'Halving removes the last binary digit.',
      'lights(i) = lights(i / 2) + the last digit of i.',
    ],
    approach:
      'Shifting right gives a smaller number whose count you already know, and only the dropped digit has to be added.',
    cost: ['O(n)', 'O(1) beyond the output'],
  }),
  problem({
    title: 'Primes below the line',
    level: 'Medium',
    pattern: maths,
    say: 'Return how many prime numbers are strictly less than `n`.',
    limits: ['0 ≤ n ≤ 1,000,000'],
    sig: 'primesBelow(n: int) -> int',
    samples: [[[10], '2, 3, 5 and 7.'], [[2]]],
    edges: [[0], [1], [3], [4]],
    random: (r) => [r.int(0, 300)],
    scale: (n) => [n],
    maxN: 1_000_000,
    solve: (n) => {
      const no = new Uint8Array(n + 1);
      let c = 0;
      for (let i = 2; i < n; i++) {
        if (no[i]) continue;
        c++;
        for (let j = i * i; j < n; j += i) no[j] = 1;
      }
      return c;
    },
    brute: (n) => seq(n, (i) => i).filter(isPrime).length,
    hints: [
      'Testing numbers one at a time is slow. Once you know 7 is prime, what do you know about others?',
      'All its larger multiples are not prime.',
      'Cross out the multiples of each prime, starting at its square. Count what is left.',
    ],
    approach:
      'The sieve of Eratosthenes. Smaller multiples were already crossed out by smaller primes, so begin at `p × p`. The total work is just above linear.',
    cost: ['O(n log log n)', 'O(n)'],
  }),
  problem({
    title: 'Happy lucky number',
    level: 'Easy',
    pattern: maths,
    say: 'Replace a number with the sum of the squares of its digits, and repeat. If you reach 1 the number is happy. Unhappy numbers go round forever. Return whether `n` is happy.',
    limits: ['1 ≤ n ≤ 2,147,483,647'],
    sig: 'isHappy(n: int) -> bool',
    samples: [[[19], '82, 68, 100, 1.'], [[2]]],
    edges: [[1], [7], [4], [2147483647]],
    random: (r) => [r.int(1, 1000)],
    scale: (n) => [1_999_999_999 - n],
    maxN: 100,
    solve: (n) => {
      const f = (x) => {
        let s = 0;
        for (; x; x = Math.floor(x / 10)) s += (x % 10) ** 2;
        return s;
      };
      let a = n;
      let b = f(n);
      while (b !== 1 && a !== b) {
        a = f(a);
        b = f(f(b));
      }
      return b === 1;
    },
    brute: (n) => {
      let x = n;
      for (let i = 0; i < 1000; i++) x = sum([...String(x)].map((d) => d * d));
      return x === 1;
    },
    hints: [
      'How can you tell that it will go on forever?',
      'You see a number you have already seen.',
      'Keep a set of seen numbers. Or use two runners, one twice as fast. In a loop they must meet.',
    ],
    approach:
      'The values quickly become small, so the sequence has to repeat. Detect the loop with a set, or with a slow and a fast runner and no extra memory.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Flip the digits',
    level: 'Medium',
    pattern: maths,
    say: 'Reverse the digits of a number, keeping its sign. If the result does not fit in a 32-bit integer, return 0.',
    limits: ['−2,147,483,648 ≤ number ≤ 2,147,483,647'],
    sig: 'flipDigits(number: int) -> int',
    samples: [
      [[-120], '−21.'],
      [[1534236469], 'The result is too large.'],
    ],
    edges: [[0], [-2147483648], [2147483647], [1463847412]],
    random: (r) => [(r.int(-2_000_000_000, 2_000_000_000) % 10 ** r.int(1, 10)) + 0],
    scale: (n) => [2_000_000_000 - n],
    maxN: 100,
    solve: (x) => {
      let r = 0;
      for (let y = Math.abs(x); y; y = Math.floor(y / 10)) r = r * 10 + (y % 10);
      r = x < 0 ? -r : r;
      return r < -(2 ** 31) || r >= 2 ** 31 ? 0 : r + 0;
    },
    brute: (x) => {
      const r = Number([...String(Math.abs(x))].reverse().join('')) * (x < 0 ? -1 : 1);
      return Math.abs(r) > 2 ** 31 - 1 ? 0 : r + 0;
    },
    hints: [
      'How do you take the last digit off a number?',
      'With mod 10, then divide by 10. How do you add it to the result?',
      'result × 10 + digit. Before multiplying, check that it will not go past the limit.',
    ],
    approach:
      'Move digits from the end of one number to the end of another. In languages with fixed-size integers, compare with the limit divided by 10 before each step.',
    cost: ['O(digits)', 'O(1)'],
  }),
  problem({
    title: 'Huge powers',
    level: 'Medium',
    pattern: maths,
    say: 'Return `base` to the power `exponent`, modulo `mod`. The exponent can be in the billions.',
    limits: ['0 ≤ base ≤ 1,000,000,000', '0 ≤ exponent ≤ 2,000,000,000', '1 ≤ mod ≤ 1,000,000,007'],
    sig: 'hugePower(base: int, exponent: int, mod: int) -> int',
    samples: [[[2, 10, 1000], '1024 mod 1000.'], [[3, 0, 7]]],
    edges: [
      [0, 0, 1],
      [0, 0, 5],
      [5, 1, 5],
    ],
    random: (r) => [r.int(0, 50), r.int(0, 60), r.int(1, 1000)],
    scale: (n) => [999_999_937, 2_000_000_000 - n, 1_000_000_007],
    maxN: 100,
    solve: (b, e, m) => {
      let r = 1n % BigInt(m);
      let x = BigInt(b) % BigInt(m);
      for (let k = e; k; k = Math.floor(k / 2)) {
        if (k % 2) r = (r * x) % BigInt(m);
        x = (x * x) % BigInt(m);
      }
      return Number(r);
    },
    brute: (b, e, m) => Number(BigInt(b) ** BigInt(e) % BigInt(m)),
    hints: [
      'Two billion multiplications is too slow. How do you get x¹⁶ with four?',
      'Keep squaring: x², x⁴, x⁸, x¹⁶. What about x¹³?',
      '13 is 8 + 4 + 1. Go through the bits of the exponent, square each time, and multiply in the ones you need. Take the remainder after every step.',
    ],
    approach:
      'Repeated squaring needs only about 31 steps. Products can reach 10¹⁸, so use a 64-bit type for them. With `mod = 1` everything is 0.',
    cost: ['O(log exponent)', 'O(1)'],
  }),
  problem({
    title: 'Spreadsheet columns',
    level: 'Easy',
    pattern: maths,
    say: 'Spreadsheet columns are named `A` to `Z`, then `AA`, `AB` and so on. Return the name of column `number`, counting from 1.',
    limits: ['1 ≤ number ≤ 2,147,483,647'],
    sig: 'columnName(number: int) -> string',
    samples: [[[28]], [[701]]],
    edges: [[1], [26], [27], [52], [702], [703]],
    random: (r) => [r.int(1, 2000)],
    scale: (n) => [2_147_483_647 - n],
    maxN: 100,
    solve: (n) => {
      let s = '';
      for (let x = n; x; x = Math.floor((x - 1) / 26))
        s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
      return s;
    },
    brute: (n) => {
      let l = [...letters.toUpperCase()];
      let k = n - 1;
      while (k >= l.length) {
        k -= l.length;
        l = [...letters.toUpperCase()].flatMap((a) => l.map((b) => a + b));
      }
      return l[k];
    },
    hints: [
      'It looks like base 26. What is missing?',
      'A zero. The digits run from 1 to 26.',
      'Subtract 1 before each mod and each division. Build the name from the right.',
    ],
    approach:
      'Taking off one first turns the digits 1 to 26 into 0 to 25, and ordinary base conversion works. Without it, `Z` and every multiple of 26 come out wrong.',
    cost: ['O(log n)', 'O(log n)'],
  }),
  problem({
    title: 'Zeros at the end',
    level: 'Medium',
    pattern: maths,
    say: 'Return how many zeros `n!` (1 × 2 × … × n) ends with, without working out the factorial.',
    limits: ['0 ≤ n ≤ 2,000,000,000'],
    sig: 'endingZeros(n: int) -> int',
    samples: [[[5], '120.'], [[25]]],
    edges: [[0], [4], [24], [125]],
    random: (r) => [r.int(0, 300)],
    scale: (n) => [2_000_000_000 - n],
    maxN: 100,
    solve: (n) => {
      let c = 0;
      for (let x = Math.floor(n / 5); x; x = Math.floor(x / 5)) c += x;
      return c;
    },
    brute: (n) => {
      let f = 1n;
      for (let i = 2n; i <= BigInt(n); i++) f *= i;
      return /0*$/.exec(String(f))[0].length;
    },
    hints: [
      'What makes a zero at the end of a number?',
      'A factor 10, which is 2 × 5. Which of the two is rarer in a factorial?',
      'The 5s. Count multiples of 5, then of 25, which have one more, then of 125, and so on.',
    ],
    approach:
      'There are always enough 2s, so count the 5s: `n/5 + n/25 + n/125 + …`. Dividing again and again adds them without overflow.',
    cost: ['O(log n)', 'O(1)'],
  }),
  problem({
    title: 'Stars on one line',
    level: 'Hard',
    pattern: maths,
    say: 'Each star is a point `[x, y]`, all different. Return the largest number of stars on one straight line.',
    limits: ['1 ≤ stars.length ≤ 400', '−10,000 ≤ x, y ≤ 10,000'],
    sig: 'starsOnLine(stars: int[][]) -> int',
    samples: [
      [
        [
          [
            [1, 1],
            [2, 2],
            [3, 3],
            [3, 4],
          ],
        ],
      ],
    ],
    edges: [
      [[[0, 0]]],
      [
        [
          [0, 0],
          [5, 5],
        ],
      ],
      [
        [
          [1, 0],
          [1, 5],
          [1, 9],
        ],
      ],
    ],
    random: (r, n) => [uniq(seq(Math.min(one(n), 60), () => r.ints(2, -3, 3)))],
    scale: (n) => [seq(n, (i) => [i, noise(i, 10_000)])],
    maxN: 400,
    growth: 2,
    solve: (p) => {
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      let best = 1;
      p.forEach(([x, y], i) => {
        const c = new Map();
        for (const [a, b] of p.slice(i + 1)) {
          let [dx, dy] = [a - x, b - y];
          const g = Math.abs(gcd(dx, dy));
          dx /= g;
          dy /= g;
          if (dx < 0 || (dx === 0 && dy < 0)) {
            dx = -dx;
            dy = -dy;
          }
          const k = dx * 100_003 + dy;
          c.set(k, (c.get(k) ?? 1) + 1);
          best = Math.max(best, c.get(k));
        }
      });
      return best;
    },
    brute: (p) =>
      Math.max(
        1,
        ...p.flatMap((a, i) =>
          p
            .slice(i + 1)
            .map(
              (b) =>
                p.filter((c) => (b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0]))
                  .length,
            ),
        ),
      ),
    hints: [
      'Fix one star. How do you tell which others lie on a line with it?',
      'They are in the same direction. Can you count directions quickly?',
      'Store each direction as (dx, dy) divided by their greatest common divisor, with a fixed sign. Decimals are not exact enough.',
    ],
    approach:
      'For each star, count the directions to the others in a map. Reducing the fraction and fixing the sign gives one key for each line. Dividing into decimals risks rounding two lines together or apart.',
    cost: ['O(n² log max)', 'O(n)'],
  }),
];
