// @ts-nocheck: tests compare every solution here with a second one, which says more than index checks.
import { problem } from '../define.ts';
import { byList, letters, noise, one, seq, spans, sum, up } from './kit.ts';

const pattern = 'Arrays and hashing';

export default [
  problem({
    title: 'Same ticket twice',
    level: 'Easy',
    pattern,
    say: 'A raffle printed `tickets[i]` for guest `i`. Return whether any number was printed more than once.',
    limits: ['1 ≤ tickets.length ≤ 200,000', '−1,000,000 ≤ tickets[i] ≤ 1,000,000'],
    sig: 'sameTicketTwice(tickets: int[]) -> bool',
    samples: [[[[4, 9, 4]], 'Ticket 4 appears twice.'], [[[3, 1, 2]]]],
    edges: [[[1]], [[0, 0]], [[-1, 1]]],
    random: (r, n) => [r.ints(one(n), -9, 9)],
    scale: (n) => [seq(n, (i) => i)],
    maxN: 200_000,
    solve: (a) => new Set(a).size < a.length,
    brute: (a) => a.some((x, i) => a.indexOf(x) !== i),
    hints: [
      'Comparing every pair works. What are you looking up again and again?',
      'Walk the list once and remember what you have passed.',
      'Keep a set. If the current number is already in it, stop and return true.',
    ],
    approach:
      'Put each number in a hash set as you pass it. Meeting one that is already there proves a repeat. Sorting first also works, at O(n log n), and needs no extra set.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Suspicious repeat visits',
    level: 'Easy',
    pattern,
    say: 'A door logs visitor numbers in order. A repeat is suspicious when the same visitor appears at two positions at most `gap` apart. Return whether any suspicious repeat exists.',
    limits: ['1 ≤ log.length ≤ 200,000', '0 ≤ gap ≤ 200,000', '−1,000,000 ≤ log[i] ≤ 1,000,000'],
    sig: 'suspiciousRepeat(log: int[], gap: int) -> bool',
    samples: [
      [[[5, 8, 5, 1], 2], 'Visitor 5 is at positions 0 and 2.'],
      [[[5, 8, 1, 5], 2], 'The two visits are 3 apart.'],
    ],
    edges: [
      [[1], 5],
      [[1, 1], 0],
      [[1, 1], 1],
      [[1, 2, 3, 1, 1], 1],
    ],
    random: (r, n) => [r.ints(one(n), -5, 5), r.int(0, 4)],
    scale: (n) => [seq(n, (i) => i % (n >> 1 || 1)), Math.max((n >> 1) - 1, 0)],
    maxN: 200_000,
    solve: (a, k) => {
      const last = new Map();
      for (let i = 0; i < a.length; i++) {
        if (last.has(a[i]) && i - last.get(a[i]) <= k) return true;
        last.set(a[i], i);
      }
      return false;
    },
    brute: (a, k) => a.some((x, i) => a.some((y, j) => j > i && j - i <= k && x === y)),
    hints: [
      'For one visit, which earlier visit by that person matters most?',
      'Only the most recent one. How would you find it without scanning back?',
      'Map each visitor to their last position. Compare, then overwrite it.',
    ],
    approach:
      'The nearest earlier visit is the only one worth checking, so store one position per visitor and overwrite it as you go. A set holding only the last `gap` visitors works too.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Same letters, new sign',
    level: 'Easy',
    pattern: 'Strings',
    say: 'A shop owner wants to reuse the letters of `oldSign` to make `newSign`. **Every** letter must be used exactly once. Return whether it can be done.',
    limits: ['1 ≤ length of each sign ≤ 200,000', 'Lowercase English letters only'],
    sig: 'sameLetters(oldSign: string, newSign: string) -> bool',
    samples: [[['listen', 'silent']], [['shop', 'shops'], 'There is no second s.']],
    edges: [
      ['a', 'a'],
      ['a', 'b'],
      ['aab', 'abb'],
    ],
    random: (r, n) => {
      const s = r.text(one(n), 'abc');
      return [s, r.int(0, 2) ? r.shuffle([...s]).join('') : r.text(one(n), 'abc')];
    },
    scale: (n) => [
      seq(n, (i) => letters[i % 26]).join(''),
      seq(n, (i) => letters[25 - (i % 26)]).join(''),
    ],
    maxN: 200_000,
    solve: (a, b) => {
      if (a.length !== b.length) return false;
      const c = new Array(26).fill(0);
      for (let i = 0; i < a.length; i++) {
        c[a.charCodeAt(i) - 97]++;
        c[b.charCodeAt(i) - 97]--;
      }
      return c.every((x) => x === 0);
    },
    brute: (a, b) => [...a].sort().join('') === [...b].sort().join(''),
    hints: [
      'Order does not matter here. What does?',
      'Two signs match when each letter appears the same number of times.',
      'Use 26 counters. Add for one sign, subtract for the other, and check that all end at zero.',
    ],
    approach:
      'Count letters up for the old sign and down for the new one. All 26 counters at zero means the letters match. Checking the lengths first lets you stop early.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Sort the scrambled labels',
    level: 'Medium',
    pattern,
    say: 'Some labels are scrambles of each other, like `tea` and `eat`. Group the positions of labels that use the same letters.\n\nReturn the groups as lists of positions. Keep positions in increasing order inside a group, and order the groups by their first position.',
    limits: [
      '1 ≤ labels.length ≤ 20,000',
      '1 ≤ labels[i].length ≤ 12',
      'Lowercase English letters only',
    ],
    sig: 'groupLabels(labels: string[]) -> int[][]',
    samples: [[[['tea', 'tan', 'eat', 'nat', 'bat']], 'tea and eat, tan and nat, and bat alone.']],
    edges: [[['a']], [['ab', 'ba', 'abc']], [['aab', 'abb']]],
    random: (r, n) => [seq(one(n), () => r.text(r.int(1, 3), 'abc'))],
    scale: (n) => [seq(n, (i) => letters[i % 26] + letters[(i * 7) % 26] + letters[(i >> 5) % 26])],
    maxN: 20_000,
    solve: (a) => {
      const g = new Map();
      a.forEach((s, i) => {
        const k = [...s].sort().join('');
        if (g.has(k)) g.get(k).push(i);
        else g.set(k, [i]);
      });
      return [...g.values()];
    },
    brute: (a) => {
      const same = (x, y) =>
        x.length === y.length &&
        [...new Set(x)].every((c) => x.split(c).length === y.split(c).length);
      const used = new Set();
      const out = [];
      a.forEach((s, i) => {
        if (used.has(i)) return;
        const g = a.flatMap((t, j) => (j >= i && same(s, t) ? [j] : []));
        for (const j of g) used.add(j);
        out.push(g);
      });
      return out;
    },
    hints: [
      'What do tea and eat turn into if you ignore order?',
      'Give each label a key that is identical for all its scrambles.',
      'Use the sorted letters as a map key, and collect positions under it.',
    ],
    approach:
      'Sorting the letters gives every scramble the same key. A map from key to positions builds the groups in one pass. A tuple of 26 letter counts is a faster key when labels are long.',
    cost: ['O(n · k log k)', 'O(n · k)'],
  }),
  problem({
    title: 'Longest run of badge numbers',
    level: 'Medium',
    pattern,
    say: 'Badges are scattered on a table in no order. Return the length of the longest run of consecutive numbers you could lay out, such as 4, 5, 6. Repeated badges count once.',
    limits: ['0 ≤ badges.length ≤ 200,000', '−1,000,000,000 ≤ badges[i] ≤ 1,000,000,000'],
    sig: 'longestRun(badges: int[]) -> int',
    samples: [[[[10, 4, 20, 5, 3]], '3, 4, 5.'], [[[]]]],
    edges: [[[7]], [[1, 1, 1]], [[-1, 0, 1]], [[1, 3, 5]]],
    random: (r, n) => [r.ints(n, -8, 8)],
    scale: (n) => [seq(n, (i) => (i * 7919) % n)],
    maxN: 200_000,
    solve: (a) => {
      const s = new Set(a);
      let best = 0;
      for (const x of s)
        if (!s.has(x - 1)) {
          let y = x;
          while (s.has(y)) y++;
          best = Math.max(best, y - x);
        }
      return best;
    },
    brute: (a) => {
      const s = [...new Set(a)].sort(up);
      let best = 0;
      let run = 0;
      s.forEach((x, i) => {
        run = i && s[i - 1] === x - 1 ? run + 1 : 1;
        best = Math.max(best, run);
      });
      return best;
    },
    hints: [
      'Sorting makes it easy. Can you avoid paying for a sort?',
      'With a set you can ask "is x + 1 here?" instantly. From which numbers is it worth counting upward?',
      'Only start counting at x when x − 1 is missing. Each number is then visited at most twice.',
    ],
    approach:
      'Put the badges in a set. A number begins a run only when `x − 1` is absent, so count up from those alone. The inner loop looks nested, but every number belongs to one run, so the total work is linear.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'The winning flavour',
    level: 'Easy',
    pattern,
    say: 'Everyone in an office voted for an ice cream flavour. One flavour got **more than half** of all votes. Return it.',
    limits: [
      '1 ≤ votes.length ≤ 200,000',
      '−1,000,000 ≤ votes[i] ≤ 1,000,000',
      'A flavour with more than half the votes always exists',
    ],
    sig: 'winningFlavour(votes: int[]) -> int',
    samples: [[[[3, 1, 3]]], [[[2, 2, 7, 7, 7, 2, 7]]]],
    edges: [[[5]], [[1, 1]], [[-1, -1, 2]]],
    random: (r, n) => {
      const k = one(n);
      const w = r.int(-5, 5);
      const more = (k >> 1) + 1;
      return [r.shuffle([...new Array(more).fill(w), ...r.ints(k - more, -5, 5)])];
    },
    scale: (n) => [seq(n, (i) => (i <= n >> 1 ? 7 : i))],
    maxN: 200_000,
    solve: (a) => {
      let pick = 0;
      let lead = 0;
      for (const x of a) {
        if (lead === 0) pick = x;
        lead += x === pick ? 1 : -1;
      }
      return pick;
    },
    brute: (a) => a.find((x) => a.filter((y) => y === x).length * 2 > a.length),
    hints: [
      'Counting with a map works. Can you do it with two variables?',
      'Pair up two different votes and throw both away. Who is still ahead?',
      'Keep a candidate and a lead. A matching vote adds one, any other removes one, and at zero you take a new candidate.',
    ],
    approach:
      'Cancelling two different votes never costs the winner its majority. Track a candidate and its lead, and replace the candidate when the lead reaches zero. Whoever is left is the winner. This is Boyer–Moore voting.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Flavours over a third',
    level: 'Medium',
    pattern,
    say: 'This time, return every flavour with **more than a third** of the votes, smallest number first. There may be none.',
    limits: ['1 ≤ votes.length ≤ 200,000', '−1,000,000 ≤ votes[i] ≤ 1,000,000'],
    sig: 'overAThird(votes: int[]) -> int[]',
    samples: [
      [[[1, 1, 2, 2, 3]], 'Two votes out of five is more than a third.'],
      [[[1, 2, 3]], 'Exactly a third is not enough.'],
    ],
    edges: [[[4]], [[1, 2]], [[0, 0, 0]], [[1, 1, 2, 3, 4, 5]]],
    random: (r, n) => [r.ints(one(n), 0, 3)],
    scale: (n) => [seq(n, (i) => (i % 5 < 2 ? 1 : i % 5 < 4 ? 2 : i))],
    maxN: 200_000,
    solve: (a) => {
      let x = null;
      let y = null;
      let i = 0;
      let j = 0;
      for (const v of a) {
        if (v === x) i++;
        else if (v === y) j++;
        else if (!i) {
          x = v;
          i = 1;
        } else if (!j) {
          y = v;
          j = 1;
        } else {
          i--;
          j--;
        }
      }
      return [...new Set([x, y])]
        .filter((v) => v !== null && a.filter((w) => w === v).length * 3 > a.length)
        .sort(up);
    },
    brute: (a) =>
      [...new Set(a)].filter((x) => a.filter((y) => y === x).length > a.length / 3).sort(up),
    hints: [
      'How many flavours could possibly pass?',
      'At most two. So how many candidates do you need to track?',
      'Keep two candidates with counters. When a vote matches neither, lower both. Count the survivors again at the end.',
    ],
    approach:
      'At most two flavours can exceed a third, so run the cancelling idea with two candidates, removing three different votes at a time. Survivors are only candidates, so a second pass must confirm them.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'The missing locker',
    level: 'Easy',
    pattern: 'Math and bits',
    say: 'Lockers are numbered `0` to `n`. You have a list of `n` different locker numbers, so exactly one is missing. Return it.',
    limits: ['1 ≤ lockers.length ≤ 60,000', 'All numbers are different and between 0 and n'],
    sig: 'missingLocker(lockers: int[]) -> int',
    samples: [[[[3, 0, 1]]], [[[0, 1]], 'The last one is missing.']],
    edges: [[[0]], [[1]], [[1, 2, 3]]],
    random: (r, n) => {
      const k = one(n);
      const gone = r.int(0, k);
      return [r.shuffle(seq(k + 1, (i) => i).filter((x) => x !== gone))];
    },
    scale: (n) => [seq(n, (i) => i + 1)],
    maxN: 60_000,
    solve: (a) => (a.length * (a.length + 1)) / 2 - sum(a),
    brute: (a) => seq(a.length + 1, (i) => i).find((x) => !a.includes(x)),
    hints: [
      'What would the total be if nothing were missing?',
      'There is a formula for 0 + 1 + … + n.',
      'Subtract the sum of the list from n(n + 1) / 2.',
    ],
    approach:
      'The gap between the full total `n(n + 1) / 2` and the actual total is the missing number. XOR of all indices and values gives the same answer and can never overflow.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'First free table',
    level: 'Hard',
    pattern,
    say: 'Bookings list table numbers, but the list also has zeros, negatives and huge numbers from typing mistakes. Return the smallest table number, starting from 1, that nobody booked.\n\nAim for linear time without extra memory.',
    limits: ['1 ≤ booked.length ≤ 200,000', '−2,147,483,648 ≤ booked[i] ≤ 2,147,483,647'],
    sig: 'firstFreeTable(booked: int[]) -> int',
    samples: [[[[3, 4, -1, 1]], 'Table 2 is free.'], [[[1, 2, 0]]], [[[7, 8]]]],
    edges: [[[1]], [[2]], [[1, 1]], [[-2147483648, 2147483647]]],
    random: (r, n) => [r.ints(one(n), -2, one(n) + 1)],
    scale: (n) => [seq(n, (i) => n - i)],
    maxN: 200_000,
    solve: (a) => {
      const n = a.length;
      for (let i = 0; i < n; i++)
        while (a[i] > 0 && a[i] <= n && a[a[i] - 1] !== a[i]) {
          const t = a[i];
          a[i] = a[t - 1];
          a[t - 1] = t;
        }
      for (let i = 0; i < n; i++) if (a[i] !== i + 1) return i + 1;
      return n + 1;
    },
    brute: (a) => {
      let x = 1;
      while (a.includes(x)) x++;
      return x;
    },
    hints: [
      'With n bookings, how large can the answer be?',
      'It is between 1 and n + 1, so other values are noise. Could the list itself record which tables are taken?',
      'Swap each value v into position v − 1. Then the first position holding the wrong value gives the answer.',
    ],
    approach:
      'The answer is at most `n + 1`. Use the list as its own lookup table by swapping every value `v` in range to index `v − 1`. Then scan for the first index that does not hold its own number. Each swap settles one value, so the work is linear.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Empty seats to the back',
    level: 'Easy',
    pattern: 'Two pointers',
    say: 'A row holds passenger numbers, with `0` for an empty seat. Move the passengers forward so that all empty seats end up at the back. Passengers keep their order. Return the new row.',
    limits: ['1 ≤ seats.length ≤ 200,000', '−1,000,000 ≤ seats[i] ≤ 1,000,000'],
    sig: 'emptySeatsBack(seats: int[]) -> int[]',
    samples: [[[[0, 4, 0, 2, 9]]], [[[0]]]],
    edges: [[[1]], [[0, 0, 1]], [[1, 0]]],
    random: (r, n) => [r.ints(one(n), -1, 3).map((x) => Math.max(0, x))],
    scale: (n) => [seq(n, (i) => (i % 2 ? i : 0))],
    maxN: 200_000,
    solve: (a) => {
      let w = 0;
      for (let i = 0; i < a.length; i++)
        if (a[i] !== 0) {
          const t = a[i];
          a[i] = a[w];
          a[w++] = t;
        }
      return a;
    },
    brute: (a) => [...a.filter((x) => x !== 0), ...a.filter((x) => x === 0)],
    hints: [
      'Building a second list is simple. Can you reuse the first?',
      'Keep one position for where the next passenger should sit.',
      'When you meet a passenger, swap them into that position and move it on by one.',
    ],
    approach:
      'A write position marks the next seat to fill. Swapping each passenger into it keeps their order and pushes the empties back.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Turn the carousel',
    level: 'Medium',
    pattern,
    say: 'A carousel has horses in a circle, listed from the entrance. It moves `steps` places forward, so the last horse becomes the first after one step. Return the new list.',
    limits: [
      '1 ≤ horses.length ≤ 200,000',
      '0 ≤ steps ≤ 1,000,000,000',
      '−1,000,000 ≤ horses[i] ≤ 1,000,000',
    ],
    sig: 'turnCarousel(horses: int[], steps: int) -> int[]',
    samples: [
      [[[1, 2, 3, 4, 5], 2], 'The last two move to the front.'],
      [[[1, 2], 5], 'Five steps is the same as one.'],
    ],
    edges: [
      [[1], 9],
      [[1, 2, 3], 0],
      [[1, 2, 3], 3],
    ],
    random: (r, n) => [r.ints(one(n), 0, 9), r.int(0, 20)],
    scale: (n) => [seq(n, (i) => i), 999_999_937],
    maxN: 200_000,
    solve: (a, k) => {
      const c = k % a.length;
      return c ? [...a.slice(-c), ...a.slice(0, -c)] : a;
    },
    brute: (a, k) => {
      for (let i = 0; i < k; i++) a.unshift(a.pop());
      return a;
    },
    hints: [
      'What happens after exactly `horses.length` steps?',
      'Only the remainder matters. Which horses end up in front?',
      'Take steps mod n. The last that many horses move to the front. In place, reverse the whole list and then each part.',
    ],
    approach:
      'A full turn changes nothing, so reduce `steps` modulo the length. The answer is the last `k` horses followed by the rest. Three reversals do the same with no extra list.',
    cost: ['O(n)', 'O(1) with reversals'],
  }),
  problem({
    title: 'Tick the counter',
    level: 'Easy',
    pattern: 'Math and bits',
    say: 'A mechanical counter shows its digits as a list, most significant first. Add one and return the digits. The counter may gain a digit.',
    limits: [
      '1 ≤ digits.length ≤ 200,000',
      '0 ≤ digits[i] ≤ 9',
      'No leading zeros, except for the number 0',
    ],
    sig: 'tickCounter(digits: int[]) -> int[]',
    samples: [[[[1, 2, 9]]], [[[9, 9]], '99 becomes 100.']],
    edges: [[[0]], [[9]], [[1, 0]]],
    random: (r, n) => {
      const k = Math.min(12, one(n));
      const d = r.ints(k, r.int(0, 1) * 8, 9);
      if (k > 1 && d[0] === 0) d[0] = 1;
      return [d];
    },
    scale: (n) => [new Array(n).fill(9)],
    maxN: 200_000,
    solve: (d) => {
      let i = d.length - 1;
      while (i >= 0 && d[i] === 9) d[i--] = 0;
      if (i < 0) d.unshift(1);
      else d[i]++;
      return d;
    },
    brute: (d) => [...String(BigInt(d.join('')) + 1n)].map(Number),
    hints: [
      'Converting to a number overflows on long counters. What would you do on paper?',
      'Only 9s pass the change along.',
      'From the right, turn 9s into 0s until you reach another digit and add one to it. If you run out, put a 1 in front.',
    ],
    approach:
      'Walk from the right turning each 9 into 0. The first other digit goes up by one and you are done. If every digit was 9, put a 1 at the front.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'One good trade',
    level: 'Easy',
    pattern: 'Greedy',
    say: '`prices[i]` is the price of a trading card on day `i`. You may buy once and sell once on a later day. Return the largest profit, or 0 if no trade makes money.',
    limits: ['1 ≤ prices.length ≤ 200,000', '0 ≤ prices[i] ≤ 1,000,000'],
    sig: 'oneGoodTrade(prices: int[]) -> int',
    samples: [[[[7, 2, 5, 1, 6]], 'Buy at 1 and sell at 6.'], [[[5, 4, 3]]]],
    edges: [[[1]], [[1, 2]], [[3, 3]], [[2, 9, 1, 3]]],
    random: (r, n) => [r.ints(one(n), 0, 20)],
    scale: (n) => [seq(n, (i) => noise(i, 1_000_000))],
    maxN: 200_000,
    solve: (a) => {
      let low = a[0];
      let best = 0;
      for (const x of a) {
        best = Math.max(best, x - low);
        low = Math.min(low, x);
      }
      return best;
    },
    brute: (a) => Math.max(0, ...a.flatMap((x, i) => a.slice(i + 1).map((y) => y - x))),
    hints: [
      'Suppose you sell today. Which day should you have bought on?',
      'The cheapest day so far. Do you need to search for it each time?',
      'Carry the lowest price seen and the best profit seen, and update both each day.',
    ],
    approach:
      'For each selling day, the best buying day is the cheapest one before it. Carry that minimum along and the best difference with it.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Trade as often as you like',
    level: 'Medium',
    pattern: 'Greedy',
    say: 'Now you may trade the card as many times as you like, holding at most one at a time. You can sell and buy again on the same day. Return the largest total profit.',
    limits: ['1 ≤ prices.length ≤ 200,000', '0 ≤ prices[i] ≤ 10,000'],
    sig: 'tradeOften(prices: int[]) -> int',
    samples: [[[[1, 5, 3, 6]], '1 to 5, then 3 to 6.'], [[[4, 2, 1]]]],
    edges: [[[1]], [[1, 2, 3]], [[2, 2]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, 9_000))],
    maxN: 200_000,
    solve: (a) => {
      let s = 0;
      for (let i = 1; i < a.length; i++) s += Math.max(0, a[i] - a[i - 1]);
      return s;
    },
    brute: (a) => {
      const go = (i, held) =>
        i === a.length
          ? 0
          : Math.max(go(i + 1, held), held ? a[i] + go(i + 1, false) : -a[i] + go(i + 1, true));
      return Math.max(0, go(0, false));
    },
    hints: [
      'Draw the prices as a line. Which parts earn money?',
      'A long climb is the same as many one-day climbs added up.',
      'Add every rise from one day to the next and ignore the falls.',
    ],
    approach:
      'Any profitable trade is the sum of its daily changes. Taking every rise and skipping every fall is therefore the best possible total.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Where the plank balances',
    level: 'Easy',
    pattern,
    say: 'Weights sit on a plank. Return the first position where the total to its left equals the total to its right. The weight at that position counts for neither side. Return −1 if there is none.',
    limits: ['1 ≤ weights.length ≤ 200,000', '−1,000 ≤ weights[i] ≤ 1,000'],
    sig: 'balancePoint(weights: int[]) -> int',
    samples: [[[[1, 7, 3, 6, 5, 6]], '1 + 7 + 3 = 5 + 6, around position 3.'], [[[1, 2, 3]]]],
    edges: [[[5]], [[0, 0]], [[2, 1, -1]]],
    random: (r, n) => [r.ints(one(n), -3, 3)],
    scale: (n) => [
      seq(n, () => 1)
        .concat([1])
        .slice(0, n),
    ],
    maxN: 200_000,
    solve: (a) => {
      const all = sum(a);
      let left = 0;
      for (let i = 0; i < a.length; i++) {
        if (left * 2 + a[i] === all) return i;
        left += a[i];
      }
      return -1;
    },
    brute: (a) => a.findIndex((_, i) => sum(a.slice(0, i)) === sum(a.slice(i + 1))),
    hints: [
      'Adding both sides again for each position repeats a lot of work.',
      'If you know the grand total and the left side, what is the right side?',
      'Right equals total − left − weight. Carry the left sum as you walk.',
    ],
    approach:
      'With the grand total known, the right side at each position is `total − left − weights[i]`. One running sum is enough.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Rainfall between two dates',
    level: 'Easy',
    pattern,
    say: '`rain[d]` is the rainfall on day `d`. Each query `[from, to]` asks for the total from day `from` to day `to`, both included. Return the answers in order.',
    limits: [
      '1 ≤ rain.length ≤ 100,000',
      '1 ≤ queries.length ≤ 100,000',
      '−1,000 ≤ rain[d] ≤ 1,000 (negative means evaporation)',
      '0 ≤ from ≤ to < rain.length',
    ],
    sig: 'rainfall(rain: int[], queries: int[][]) -> int[]',
    samples: [
      [
        [
          [3, 0, 2, 5],
          [
            [0, 2],
            [1, 3],
          ],
        ],
        '3 + 0 + 2, then 0 + 2 + 5.',
      ],
    ],
    edges: [
      [[4], [[0, 0]]],
      [
        [1, -1],
        [
          [0, 1],
          [1, 1],
        ],
      ],
    ],
    random: (r, n) => [
      r.ints(one(n), -5, 5),
      seq(one(n), () => {
        const a = r.int(0, one(n) - 1);
        return [a, r.int(a, one(n) - 1)];
      }),
    ],
    scale: (n) => [seq(n, (i) => noise(i, 1000)), seq(n, (i) => [i >> 2, n - 1 - (i >> 2)])],
    maxN: 100_000,
    solve: (a, q) => {
      const p = [0];
      for (const x of a) p.push(p.at(-1) + x);
      return q.map(([i, j]) => p[j + 1] - p[i]);
    },
    brute: (a, q) => q.map(([i, j]) => sum(a.slice(i, j + 1))),
    hints: [
      'Many queries add the same days again.',
      'If you knew the total up to every day, how would you get a range?',
      'Build running totals with a 0 in front. A range is `total[to + 1] − total[from]`.',
    ],
    approach:
      'Precompute running totals once. Each query is then one subtraction. The extra 0 at the start removes the special case for ranges that begin on day 0.',
    cost: ['O(n + q)', 'O(n)'],
  }),
  problem({
    title: 'Salary raises in bulk',
    level: 'Medium',
    pattern,
    say: '`n` desks start with a salary of 0. Each change `[from, to, amount]` adds `amount` to every desk from `from` to `to`, both included. Return the final salaries.',
    limits: ['1 ≤ n ≤ 100,000', '0 ≤ changes.length ≤ 100,000', '−1,000 ≤ amount ≤ 1,000'],
    sig: 'bulkRaises(n: int, changes: int[][]) -> int[]',
    samples: [
      [
        [
          5,
          [
            [1, 3, 2],
            [2, 4, 3],
          ],
        ],
        '0, 2, 5, 5, 3.',
      ],
    ],
    edges: [
      [1, []],
      [1, [[0, 0, 5]]],
      [
        3,
        [
          [0, 2, 1],
          [0, 2, -1],
        ],
      ],
    ],
    random: (r, n) => {
      const k = one(n);
      return [
        k,
        seq(r.int(0, k), () => {
          const a = r.int(0, k - 1);
          return [a, r.int(a, k - 1), r.int(-5, 5)];
        }),
      ];
    },
    scale: (n) => [n, seq(n, (i) => [i >> 1, n - 1 - (i >> 2), (i % 9) - 4])],
    maxN: 100_000,
    solve: (n, c) => {
      const d = new Array(n + 1).fill(0);
      for (const [a, b, x] of c) {
        d[a] += x;
        d[b + 1] -= x;
      }
      let run = 0;
      return seq(n, (i) => (run += d[i]));
    },
    brute: (n, c) => seq(n, (i) => sum(c.filter(([a, b]) => a <= i && i <= b).map((x) => x[2]))),
    hints: [
      'Touching every desk for every change is too slow. Where does a change actually begin and end?',
      'Record only two events: the raise starts here, and stops there.',
      'Add the amount at `from`, subtract it at `to + 1`, then take a running sum.',
    ],
    approach:
      'Store differences instead of salaries. Each change touches two entries, and one running sum at the end turns the differences back into salaries.',
    cost: ['O(n + c)', 'O(n)'],
  }),
  problem({
    title: 'Fair sharing stretches',
    level: 'Medium',
    pattern,
    say: 'Sweets come in bags along a table. A stretch of neighbouring bags is fair when its total divides evenly among `friends`. Return how many non-empty stretches are fair.',
    limits: [
      '1 ≤ bags.length ≤ 50,000',
      '−10,000 ≤ bags[i] ≤ 10,000 (negative means owed)',
      '2 ≤ friends ≤ 10,000',
    ],
    sig: 'fairStretches(bags: int[], friends: int) -> int',
    samples: [[[[4, 5, 0, -2, -3, 1], 5]], [[[3], 2]]],
    edges: [
      [[0], 2],
      [[-2], 2],
      [[-1, 2, 9], 2],
    ],
    random: (r, n) => [r.ints(one(n), -6, 6), r.int(2, 5)],
    scale: (n) => [seq(n, (i) => noise(i, 9999) - 5000), 9973],
    maxN: 50_000,
    solve: (a, k) => {
      const c = new Map([[0, 1]]);
      let run = 0;
      let out = 0;
      for (const x of a) {
        run = (((run + x) % k) + k) % k;
        out += c.get(run) ?? 0;
        c.set(run, (c.get(run) ?? 0) + 1);
      }
      return out;
    },
    brute: (a, k) => spans(a.length).filter(([i, j]) => sum(a.slice(i, j)) % k === 0).length,
    hints: [
      'Write a stretch as the difference of two running totals.',
      'When does that difference divide evenly?',
      'When both totals leave the same remainder. Count how often each remainder has appeared, and make negatives positive first.',
    ],
    approach:
      'A stretch is fair when the running totals at its two ends share a remainder. Count remainders as you go, starting with one 0 for the empty prefix. In many languages `%` can be negative, so add `friends` before using it.',
    cost: ['O(n)', 'O(friends)'],
  }),
  problem({
    title: 'Equal wins and losses',
    level: 'Medium',
    pattern,
    say: 'A season is a list of `1` for a win and `0` for a loss. Return the length of the longest unbroken stretch with as many wins as losses.',
    limits: ['1 ≤ games.length ≤ 200,000', 'games[i] is 0 or 1'],
    sig: 'equalStretch(games: int[]) -> int',
    samples: [[[[0, 1, 1, 0, 1, 1, 1]], 'The first four games.'], [[[1, 1]]]],
    edges: [[[0]], [[0, 1]], [[0, 0, 1, 0, 0, 0, 1, 1]]],
    random: (r, n) => [r.ints(one(n), 0, 1)],
    scale: (n) => [seq(n, (i) => (i < n / 2 ? 0 : 1))],
    maxN: 200_000,
    solve: (a) => {
      const at = new Map([[0, -1]]);
      let s = 0;
      let best = 0;
      a.forEach((x, i) => {
        s += x ? 1 : -1;
        if (at.has(s)) best = Math.max(best, i - at.get(s));
        else at.set(s, i);
      });
      return best;
    },
    brute: (a) =>
      Math.max(
        0,
        ...spans(a.length)
          .filter(([i, j]) => sum(a.slice(i, j)) * 2 === j - i)
          .map(([i, j]) => j - i),
      ),
    hints: [
      'Treat a loss as −1. What total are you looking for?',
      'A stretch adds to 0 when the running total is the same at both ends.',
      'Remember the first position of each running total. A repeat gives a stretch from there to here.',
    ],
    approach:
      'With losses as −1, a balanced stretch sums to zero, so its ends share a running total. Keep only the earliest position of each total, because that gives the longest stretch.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'The first one-off letter',
    level: 'Easy',
    pattern: 'Strings',
    say: 'Return the position of the first letter in `message` that appears only once, or −1 if every letter repeats.',
    limits: ['1 ≤ message.length ≤ 200,000', 'Lowercase English letters only'],
    sig: 'firstOneOff(message: string) -> int',
    samples: [[['level'], 'v is the only one-off letter.'], [['noon']]],
    edges: [['a'], ['aab'], ['abab']],
    random: (r, n) => [r.text(one(n), 'abcd')],
    scale: (n) => [`${'ab'.repeat(n >> 1).slice(0, n - 1)}z`],
    maxN: 200_000,
    solve: (s) => {
      const c = {};
      for (const x of s) c[x] = (c[x] ?? 0) + 1;
      for (let i = 0; i < s.length; i++) if (c[s[i]] === 1) return i;
      return -1;
    },
    brute: (s) => [...s].findIndex((c) => s.indexOf(c) === s.lastIndexOf(c)),
    hints: [
      'You cannot know a letter is a one-off until you have seen the whole message.',
      'So look twice. What does the first pass collect?',
      'Count every letter, then walk again and return the first with a count of one.',
    ],
    approach:
      'One pass counts letters and a second finds the first with a count of one. The counts fit in 26 slots whatever the length.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Magazine message',
    level: 'Easy',
    pattern: 'Strings',
    say: 'You cut letters out of `magazine` to spell `note`. Each cut letter can be used once. Return whether you have enough letters.',
    limits: ['1 ≤ length of each ≤ 200,000', 'Lowercase English letters only'],
    sig: 'canSpell(note: string, magazine: string) -> bool',
    samples: [[['aab', 'baba']], [['aab', 'abb'], 'Only one a.']],
    edges: [
      ['a', 'a'],
      ['a', 'b'],
      ['aa', 'a'],
    ],
    random: (r, n) => [r.text(one(n), 'abc'), r.text(one(n) + r.int(0, 4), 'abc')],
    scale: (n) => ['ab'.repeat(n >> 1), 'ba'.repeat(n >> 1)],
    maxN: 200_000,
    solve: (a, b) => {
      const c = {};
      for (const x of b) c[x] = (c[x] ?? 0) + 1;
      for (const x of a) {
        if (!c[x]) return false;
        c[x]--;
      }
      return true;
    },
    brute: (a, b) => {
      const left = [...b];
      return [...a].every((x) => {
        const i = left.indexOf(x);
        if (i < 0) return false;
        left.splice(i, 1);
        return true;
      });
    },
    hints: [
      'Think of the magazine as stock and the note as orders.',
      'How much of each letter is in stock?',
      'Count the magazine letters, take one off per note letter, and fail when a count is already zero.',
    ],
    approach:
      'Count the letters you have, then spend them. Running out of any letter means the note cannot be made.',
    cost: ['O(n + m)', 'O(1)'],
  }),
  problem({
    title: 'Secret alphabet',
    level: 'Easy',
    pattern: 'Strings',
    say: 'Two words have the same shape if you can turn the first into the second by swapping each letter for another, always the same way. Two different letters may not turn into the same letter. Return whether `a` and `b` have the same shape.',
    limits: ['1 ≤ a.length = b.length ≤ 100,000', 'Lowercase English letters only'],
    sig: 'sameShape(a: string, b: string) -> bool',
    samples: [
      [['paper', 'title']],
      [['foo', 'bar'], 'o would have to be both a and r.'],
      [['ab', 'cc'], 'a and b would both turn into c.'],
    ],
    edges: [
      ['a', 'a'],
      ['ab', 'ba'],
      ['aba', 'baa'],
    ],
    random: (r, n) => {
      const s = r.text(one(n), 'abc');
      const m = r.shuffle([...'xyz']);
      return [
        s,
        r.int(0, 1) ? [...s].map((c) => m['abc'.indexOf(c)]).join('') : r.text(s.length, 'xyz'),
      ];
    },
    scale: (n) => [
      seq(n, (i) => letters[i % 26]).join(''),
      seq(n, (i) => letters[(i + 3) % 26]).join(''),
    ],
    maxN: 100_000,
    solve: (a, b) => {
      const f = new Map();
      const g = new Map();
      for (let i = 0; i < a.length; i++) {
        if ((f.get(a[i]) ?? b[i]) !== b[i] || (g.get(b[i]) ?? a[i]) !== a[i]) return false;
        f.set(a[i], b[i]);
        g.set(b[i], a[i]);
      }
      return true;
    },
    brute: (a, b) => [...a].every((_, i) => a.indexOf(a[i]) === b.indexOf(b[i])),
    hints: [
      'Write down what each letter turns into as you go. When does it go wrong?',
      'One map catches a letter turning into two things. What does it miss?',
      'Keep a second map in the other direction, to catch two letters turning into one.',
    ],
    approach:
      'The swap must be one-to-one, so check it both ways with two maps. Comparing the first position of each letter in both words gives the same answer.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Shared shopping list',
    level: 'Easy',
    pattern,
    say: 'Two flatmates each write a shopping list of item numbers. Return what both lists have in common, smallest first. If an item is on both lists several times, include it as many times as it appears on **both**.',
    limits: ['1 ≤ length of each list ≤ 100,000', '0 ≤ item number ≤ 1,000,000'],
    sig: 'sharedItems(first: int[], second: int[]) -> int[]',
    samples: [
      [
        [
          [4, 1, 4, 4],
          [4, 9, 4],
        ],
        'Both have two 4s.',
      ],
      [[[1], [2]]],
    ],
    edges: [
      [[1], [1]],
      [[1, 1], [1]],
      [
        [3, 2, 1],
        [1, 2, 3],
      ],
    ],
    random: (r, n) => [r.ints(one(n), 0, 5), r.ints(one(n), 0, 5)],
    scale: (n) => [seq(n, (i) => noise(i, n)), seq(n, (i) => noise(i, n >> 1 || 1))],
    maxN: 100_000,
    solve: (a, b) => {
      const c = new Map();
      for (const x of a) c.set(x, (c.get(x) ?? 0) + 1);
      const out = [];
      for (const x of b)
        if (c.get(x) > 0) {
          out.push(x);
          c.set(x, c.get(x) - 1);
        }
      return out.sort(up);
    },
    brute: (a, b) => {
      const left = [...b];
      return a
        .filter((x) => {
          const i = left.indexOf(x);
          if (i < 0) return false;
          left.splice(i, 1);
          return true;
        })
        .sort(up);
    },
    hints: [
      'A set would lose the repeats. What keeps them?',
      'Count one list, then spend those counts with the other.',
      'For each item on the second list, take it if its count is above zero and lower the count. Sort the result.',
    ],
    approach:
      'Count the first list, then walk the second and take an item whenever its count is above zero. If both lists are already sorted, two pointers do it without the map.',
    cost: ['O(n log n)', 'O(n)'],
  }),
  problem({
    title: 'The next house number',
    level: 'Medium',
    pattern,
    say: 'You have digit plates for a house number, shown in order. Rearrange them to make the **next larger** arrangement. If this is already the largest, return the smallest arrangement.',
    limits: ['1 ≤ plates.length ≤ 100,000', '0 ≤ plates[i] ≤ 100'],
    sig: 'nextArrangement(plates: int[]) -> int[]',
    samples: [
      [[[1, 3, 2]], 'After 1 3 2 comes 2 1 3.'],
      [[[3, 2, 1]], 'It was the largest, so it starts again.'],
    ],
    edges: [[[1]], [[1, 1, 5]], [[1, 5, 1]], [[2, 2]]],
    random: (r, n) => [r.ints(Math.min(one(n), 6), 0, 3)],
    scale: (n) => [[1, ...seq(n - 1, (i) => 100 - Math.floor((i * 100) / n))]],
    maxN: 100_000,
    solve: (a) => {
      let i = a.length - 2;
      while (i >= 0 && a[i] >= a[i + 1]) i--;
      if (i >= 0) {
        let j = a.length - 1;
        while (a[j] <= a[i]) j--;
        [a[i], a[j]] = [a[j], a[i]];
      }
      return [...a.slice(0, i + 1), ...a.slice(i + 1).reverse()];
    },
    brute: (a) => {
      const all = new Map();
      const go = (left, cur) => {
        if (!left.length) all.set(cur.join(), cur);
        left.forEach((x, i) => {
          go([...left.slice(0, i), ...left.slice(i + 1)], [...cur, x]);
        });
      };
      go(a, []);
      const s = [...all.values()].sort(byList);
      return s[(s.findIndex((x) => byList(x, a) === 0) + 1) % s.length];
    },
    hints: [
      'Change as little as possible, as far right as possible.',
      'From the right, find the first plate smaller than the one after it. Everything beyond it is in falling order.',
      'Swap that plate with the smallest larger one to its right, then reverse what follows.',
    ],
    approach:
      'The falling tail is already as large as it can be, so the plate just before it must grow. Swap in the next larger plate from the tail, then reverse the tail to make it as small as possible.',
    cost: ['O(n)', 'O(1)'],
  }),
  problem({
    title: 'Reviewer rank',
    level: 'Medium',
    pattern,
    say: 'A reviewer has rank `r` when at least `r` of their reviews each got at least `r` likes. `likes[i]` is the likes on review `i`. Return the highest rank they reach.',
    limits: ['1 ≤ likes.length ≤ 200,000', '0 ≤ likes[i] ≤ 1,000,000'],
    sig: 'reviewerRank(likes: int[]) -> int',
    samples: [[[[3, 0, 6, 1, 5]], 'Three reviews have 3 or more likes.'], [[[1, 1, 1]]]],
    edges: [[[0]], [[100]], [[4, 4, 4, 4]]],
    random: (r, n) => [r.ints(one(n), 0, 9)],
    scale: (n) => [seq(n, (i) => noise(i, n))],
    maxN: 200_000,
    solve: (a) => {
      const n = a.length;
      const c = new Array(n + 1).fill(0);
      for (const x of a) c[Math.min(x, n)]++;
      let have = 0;
      for (let r = n; ; r--) {
        have += c[r];
        if (have >= r) return r;
      }
    },
    brute: (a) => {
      let r = 0;
      while (a.filter((x) => x >= r + 1).length >= r + 1) r++;
      return r;
    },
    hints: [
      'Sort the reviews from most liked. What do you see at position r?',
      'The rank is never above the number of reviews, so very large counts all behave the same.',
      'Bucket the likes, capping at n. Walk down from n adding buckets until the number of reviews reaches the rank.',
    ],
    approach:
      'Sorting works in O(n log n). Because the rank cannot exceed `n`, you can cap each count at `n`, bucket them and walk down until enough reviews are above the line.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Seating chart check',
    level: 'Medium',
    pattern: 'Matrix',
    say: 'A square chart shows a guest group in each seat, with `0` for an empty seat. The host allows no group twice in the same row or the same column. Return whether the chart is allowed.',
    limits: ['1 ≤ chart.length = chart[i].length ≤ 400', '0 ≤ chart[i][j] ≤ 1,000'],
    sig: 'chartAllowed(chart: int[][]) -> bool',
    samples: [
      [
        [
          [
            [1, 2],
            [2, 0],
          ],
        ],
      ],
      [
        [
          [
            [1, 0],
            [1, 2],
          ],
        ],
        'Group 1 is twice in the first column.',
      ],
    ],
    edges: [
      [[[0]]],
      [
        [
          [0, 0],
          [0, 0],
        ],
      ],
      [
        [
          [3, 3],
          [0, 0],
        ],
      ],
    ],
    random: (r, n) => {
      const k = Math.min(20, one(n >> 1));
      return [seq(k, () => seq(k, () => (r.int(0, 2) ? 0 : r.int(1, 9))))];
    },
    scale: (n) => [seq(n, (i) => seq(n, (j) => 1 + ((i + j) % n)))],
    maxN: 400,
    growth: 2,
    solve: (g) => {
      const n = g.length;
      const cols = seq(n, () => new Set());
      for (const row of g) {
        const seen = new Set();
        for (let j = 0; j < n; j++) {
          const x = row[j];
          if (!x) continue;
          if (seen.has(x) || cols[j].has(x)) return false;
          seen.add(x);
          cols[j].add(x);
        }
      }
      return true;
    },
    brute: (g) => {
      const ok = (l) => {
        const f = l.filter((x) => x);
        return new Set(f).size === f.length;
      };
      return g.every(ok) && g.every((_, j) => ok(g.map((r) => r[j])));
    },
    hints: [
      'Check one row. What do you need to remember while reading it?',
      'Columns are the same check, sideways. Can both happen in one pass?',
      'Use one set per row and one per column. Skip zeros and fail on the first repeat.',
    ],
    approach:
      'Read every seat once while keeping a set for the current row and one for each column. A group already in either set breaks the rule.',
    cost: ['O(n²)', 'O(n²)'],
  }),
  problem({
    title: 'Clear view to the sea',
    level: 'Easy',
    pattern: 'Stack',
    say: 'Buildings stand in a line with the sea on the right. A building has a view when every building to its right is **shorter**. Return the positions with a view, in increasing order.',
    limits: ['1 ≤ heights.length ≤ 200,000', '1 ≤ heights[i] ≤ 1,000,000'],
    sig: 'seaViews(heights: int[]) -> int[]',
    samples: [
      [[[4, 2, 3, 1]], 'Position 1 is blocked by position 2.'],
      [[[2, 2]], 'Equal height blocks the view.'],
    ],
    edges: [[[1]], [[1, 2, 3]], [[3, 2, 1]]],
    random: (r, n) => [r.ints(one(n), 1, 9)],
    scale: (n) => [seq(n, (i) => n - i)],
    maxN: 200_000,
    solve: (a) => {
      const out = [];
      let top = 0;
      for (let i = a.length - 1; i >= 0; i--)
        if (a[i] > top) {
          out.push(i);
          top = a[i];
        }
      return out.reverse();
    },
    brute: (a) => a.flatMap((x, i) => (a.slice(i + 1).every((y) => y < x) ? [i] : [])),
    hints: [
      'Which side should you start from?',
      'Coming from the sea, what one fact about the buildings you passed matters?',
      'Carry the tallest height seen from the right. A strictly taller building has a view. Reverse the result.',
    ],
    approach:
      'Walk from the sea and keep the tallest height so far. Any strictly taller building sees over everything you have passed.',
    cost: ['O(n)', 'O(1) beyond the output'],
  }),
  problem({
    title: 'Pairs exactly apart',
    level: 'Medium',
    pattern,
    say: 'Return how many **different** pairs of values `(x, y)` from the list have `y − x = gap`. Repeated values do not create new pairs, but a pair needs two separate items, so a gap of 0 needs a repeated value.',
    limits: [
      '1 ≤ values.length ≤ 200,000',
      '−1,000,000 ≤ values[i] ≤ 1,000,000',
      '0 ≤ gap ≤ 2,000,000',
    ],
    sig: 'pairsApart(values: int[], gap: int) -> int',
    samples: [
      [[[3, 1, 4, 1, 5], 2], '(1, 3) and (3, 5).'],
      [[[1, 3, 1, 5, 4], 0], 'Only 1 repeats.'],
    ],
    edges: [
      [[1], 0],
      [[2, 2, 2], 0],
      [[1, 2], 1],
    ],
    random: (r, n) => [r.ints(one(n), -5, 5), r.int(0, 4)],
    scale: (n) => [seq(n, (i) => i), 1],
    maxN: 200_000,
    solve: (a, k) => {
      const c = new Map();
      for (const x of a) c.set(x, (c.get(x) ?? 0) + 1);
      let out = 0;
      for (const [x, n] of c) if (k ? c.has(x + k) : n > 1) out++;
      return out;
    },
    brute: (a, k) => {
      const s = new Set();
      a.forEach((x, i) => {
        a.forEach((y, j) => {
          if (i !== j && y - x === k) s.add(x);
        });
      });
      return s.size;
    },
    hints: [
      'Fix the smaller value. What must the other be?',
      'Work on the distinct values, so nothing is counted twice.',
      'Count each value in a map. For each distinct x look for x + gap, and for a gap of 0 check that x appears twice.',
    ],
    approach:
      'Each pair is decided by its smaller value, so loop over distinct values and look up `x + gap`. A gap of zero is the special case, where the value must appear at least twice.',
    cost: ['O(n)', 'O(n)'],
  }),
  problem({
    title: 'Shared start',
    level: 'Easy',
    pattern: 'Strings',
    say: 'Return the longest text that every word in `words` starts with. It may be empty.',
    limits: [
      '1 ≤ words.length ≤ 20,000',
      '0 ≤ words[i].length ≤ 100',
      'Lowercase English letters only',
    ],
    sig: 'sharedStart(words: string[]) -> string',
    samples: [[[['flower', 'flow', 'flight']]], [[['dog', 'car']], 'Nothing is shared.']],
    edges: [[['a']], [['', 'b']], [['ab', 'ab']]],
    random: (r, n) => {
      const s = r.text(3, 'ab');
      return [seq(one(n), () => s.slice(0, r.int(1, 3)) + r.text(r.int(0, 2), 'ab'))];
    },
    scale: (n) => [seq(n, (i) => 'abcdefgh'.repeat(3) + letters[i % 26])],
    maxN: 20_000,
    solve: (w) => {
      let k = w[0].length;
      for (const s of w) {
        let i = 0;
        while (i < k && s[i] === w[0][i]) i++;
        k = i;
      }
      return w[0].slice(0, k);
    },
    brute: (w) => {
      let s = w[0];
      while (!w.every((x) => x.startsWith(s))) s = s.slice(0, -1);
      return s;
    },
    hints: [
      'The answer is a prefix of the first word. Why?',
      'So you only need to find where to cut that word.',
      'Compare each word with the first and shorten the cut whenever they differ sooner.',
    ],
    approach:
      'Hold the first word as the candidate and shorten it at the first mismatch with each other word. The cut can only move left.',
    cost: ['O(total letters)', 'O(1)'],
  }),
];
