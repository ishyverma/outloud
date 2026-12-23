/** What the little games ask. Every program here is run by `test/arcade.test.ts`. */

export interface Bug {
  id: string;
  goal: string;
  lines: string[];
  /** Which line is wrong, counted from 0, and what it should say. */
  bug: number;
  fix: string;
  why: string;
}

export const BUGS: Bug[] = [
  {
    id: 'find',
    goal: 'Find x in a sorted list, or return -1.',
    lines: [
      'def find(a, x):',
      '    lo, hi = 0, len(a) - 1',
      '    while lo < hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] == x:',
      '            return mid',
      '        if a[mid] < x:',
      '            lo = mid + 1',
      '        else:',
      '            hi = mid - 1',
      '    return -1',
    ],
    bug: 2,
    fix: '    while lo <= hi:',
    why: 'When lo and hi meet, one number is still unchecked.',
  },
  {
    id: 'biggest',
    goal: 'Return the biggest number. They may all be negative.',
    lines: [
      'def biggest(a):',
      '    best = 0',
      '    for n in a:',
      '        if n > best:',
      '            best = n',
      '    return best',
    ],
    bug: 1,
    fix: '    best = a[0]',
    why: 'If every number is below zero, 0 wins without being in the list.',
  },
  {
    id: 'pair',
    goal: 'Return two positions whose numbers add up to goal.',
    lines: [
      'def pair(a, goal):',
      '    seen = {}',
      '    for i, n in enumerate(a):',
      '        if goal - n in seen:',
      '            return [seen[goal - n], i]',
      '        seen[i] = n',
      '    return []',
    ],
    bug: 5,
    fix: '        seen[n] = i',
    why: 'We look things up by number, so the number has to be the key.',
  },
  {
    id: 'longest',
    goal: 'Return the length of the longest run with no repeated letter.',
    lines: [
      'def longest(s):',
      '    last, start, best = {}, 0, 0',
      '    for i, c in enumerate(s):',
      '        if c in last and last[c] >= start:',
      '            start = last[c]',
      '        last[c] = i',
      '        best = max(best, i - start + 1)',
      '    return best',
    ],
    bug: 4,
    fix: '            start = last[c] + 1',
    why: 'The window has to start after the old copy, or the letter is in it twice.',
  },
  {
    id: 'balanced',
    goal: 'Say whether every ( has its own ).',
    lines: [
      'def balanced(s):',
      '    stack = []',
      '    for c in s:',
      '        if c == "(":',
      '            stack.append(c)',
      '        elif not stack:',
      '            return False',
      '        else:',
      '            stack.pop()',
      '    return True',
    ],
    bug: 9,
    fix: '    return not stack',
    why: 'Anything left on the stack was opened and never closed.',
  },
  {
    id: 'reverse',
    goal: 'Reverse a linked list and return its new head.',
    lines: [
      'def reverse(head):',
      '    prev = None',
      '    while head:',
      '        after = head.next',
      '        head.next = prev',
      '        prev = head',
      '        head = after',
      '    return head',
    ],
    bug: 7,
    fix: '    return prev',
    why: 'The loop ends when head is empty. The last real node is prev.',
  },
  {
    id: 'coins',
    goal: 'Return the fewest coins that make total, or -1.',
    lines: [
      'def coins(kinds, total):',
      '    best = [0] + [total + 1] * total',
      '    for t in range(1, total + 1):',
      '        for c in kinds:',
      '            if c <= t:',
      '                best[t] = min(best[t], best[t - c])',
      '    return best[total] if best[total] <= total else -1',
    ],
    bug: 5,
    fix: '                best[t] = min(best[t], best[t - c] + 1)',
    why: 'Using coin c costs one coin, and nobody was counting it.',
  },
  {
    id: 'steps',
    goal: 'Return the fewest steps from start to end.',
    lines: [
      'def steps(graph, start, end):',
      '    queue, seen = deque([(start, 0)]), {start}',
      '    while queue:',
      '        node, far = queue.pop()',
      '        if node == end:',
      '            return far',
      '        for n in graph[node]:',
      '            if n not in seen:',
      '                seen.add(n)',
      '                queue.append((n, far + 1))',
      '    return -1',
    ],
    bug: 3,
    fix: '        node, far = queue.popleft()',
    why: 'pop takes the newest, which goes deep first. The shortest way needs the oldest.',
  },
  {
    id: 'depth',
    goal: 'Return how many levels a tree has.',
    lines: [
      'def depth(node):',
      '    if not node:',
      '        return 0',
      '    left = depth(node.left)',
      '    right = depth(node.right)',
      '    return 1 + min(left, right)',
    ],
    bug: 5,
    fix: '    return 1 + max(left, right)',
    why: 'A tree is as deep as its deepest side, not its shallowest.',
  },
  {
    id: 'merge',
    goal: 'Join meetings that overlap.',
    lines: [
      'def merge(times):',
      '    times.sort()',
      '    out = [times[0]]',
      '    for a, b in times[1:]:',
      '        if a <= out[-1][1]:',
      '            out[-1][1] = b',
      '        else:',
      '            out.append([a, b])',
      '    return out',
    ],
    bug: 5,
    fix: '            out[-1][1] = max(out[-1][1], b)',
    why: 'A short meeting inside a long one would cut the long one off.',
  },
  {
    id: 'close',
    goal: 'The list is sorted. Return two positions that add up to goal.',
    lines: [
      'def close(a, goal):',
      '    i, j = 0, len(a) - 1',
      '    while i < j:',
      '        total = a[i] + a[j]',
      '        if total == goal:',
      '            return [i, j]',
      '        if total > goal:',
      '            i += 1',
      '        else:',
      '            j -= 1',
      '    return []',
    ],
    bug: 6,
    fix: '        if total < goal:',
    why: 'Moving i makes the sum bigger, so do it when the sum is too small.',
  },
];

export interface Program {
  id: string;
  goal: string;
  /** Always shown. The rest has to be put in order. */
  head: string;
  /** In the only order that works. */
  lines: string[];
  why: string;
}

export const PROGRAMS: Program[] = [
  {
    id: 'biggest',
    goal: 'Return the biggest number in the list.',
    head: 'def biggest(a):',
    lines: [
      '    best = a[0]',
      '    for n in a:',
      '        if n > best:',
      '            best = n',
      '    return best',
    ],
    why: 'Start with a real number from the list, then let anything bigger replace it.',
  },
  {
    id: 'counts',
    goal: 'Count how often each letter appears.',
    head: 'def counts(s):',
    lines: [
      '    out = {}',
      '    for c in s:',
      '        if c not in out:',
      '            out[c] = 0',
      '        out[c] += 1',
      '    return out',
    ],
    why: 'A key has to exist before you can add one to it.',
  },
  {
    id: 'twice',
    goal: 'Say whether any number appears twice.',
    head: 'def twice(a):',
    lines: [
      '    seen = set()',
      '    for n in a:',
      '        if n in seen:',
      '            return True',
      '        seen.add(n)',
      '    return False',
    ],
    why: 'Check first, then remember. The other way round, every number meets itself.',
  },
  {
    id: 'mirror',
    goal: 'Say whether a word reads the same backwards.',
    head: 'def mirror(s):',
    lines: [
      '    i, j = 0, len(s) - 1',
      '    while i < j:',
      '        if s[i] != s[j]:',
      '            return False',
      '        i, j = i + 1, j - 1',
      '    return True',
    ],
    why: 'Compare the two ends, then step both inwards until they meet.',
  },
  {
    id: 'window',
    goal: 'Return the biggest sum of k numbers in a row.',
    head: 'def window(a, k):',
    lines: [
      '    total = sum(a[:k])',
      '    best = total',
      '    for i in range(k, len(a)):',
      '        total += a[i] - a[i - k]',
      '        best = max(best, total)',
      '    return best',
    ],
    why: 'Slide by one: add the number that enters, drop the one that leaves.',
  },
  {
    id: 'stairs',
    goal: 'Count the ways up n stairs, one or two at a time.',
    head: 'def stairs(n):',
    lines: [
      '    a, b = 1, 1',
      '    for _ in range(n - 1):',
      '        a, b = b, a + b',
      '    return b',
    ],
    why: 'You reach a stair from one below or two below, so add those two answers.',
  },
  {
    id: 'reverse',
    goal: 'Reverse a linked list.',
    head: 'def reverse(head):',
    lines: [
      '    prev = None',
      '    while head:',
      '        after = head.next',
      '        head.next = prev',
      '        prev = head',
      '        head = after',
      '    return prev',
    ],
    why: 'Save the next node before you turn the arrow round, or the rest is lost.',
  },
  {
    id: 'depth',
    goal: 'Return how many levels a tree has.',
    head: 'def depth(node):',
    lines: [
      '    if not node:',
      '        return 0',
      '    left, right = depth(node.left), depth(node.right)',
      '    return 1 + max(left, right)',
    ],
    why: 'Stop at nothing, ask both sides, then add one for yourself.',
  },
  {
    id: 'find',
    goal: 'Find x in a sorted list, or return -1.',
    head: 'def find(a, x):',
    lines: [
      '    lo, hi = 0, len(a) - 1',
      '    while lo <= hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] == x: return mid',
      '        elif a[mid] < x: lo = mid + 1',
      '        else: hi = mid - 1',
      '    return -1',
    ],
    why: 'Look in the middle, throw away the half that can\u2019t hold x, repeat.',
  },
];

export const COSTS = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'] as const;
export type Cost = (typeof COSTS)[number];
/** Steps for 16 things, to show how far apart they really are. */
export const STEPS: Record<Cost, number> = {
  'O(1)': 1,
  'O(log n)': 4,
  'O(n)': 16,
  'O(n log n)': 64,
  'O(n²)': 256,
  'O(2ⁿ)': 65_536,
};

export const SNIPPETS: { code: string; cost: Cost; why: string }[] = [
  {
    code: 'return a[0] + a[-1]',
    cost: 'O(1)',
    why: 'Two look-ups, however long the list is.',
  },
  {
    code: 'for i in range(100):\n    print(a[i])',
    cost: 'O(1)',
    why: 'Always 100 steps. It never looks at how long the list is.',
  },
  {
    code: '# ages is a dictionary\nreturn ages["Asha"]',
    cost: 'O(1)',
    why: 'A dictionary goes straight to the key, on average.',
  },
  {
    code: 'while n > 1:\n    n = n // 2',
    cost: 'O(log n)',
    why: 'Halving gets from a million to one in about 20 steps.',
  },
  {
    code: 'i = 1\nwhile i < n:\n    i = i * 2',
    cost: 'O(log n)',
    why: 'Doubling is halving the other way round.',
  },
  {
    code: 'for x in a:\n    total += x',
    cost: 'O(n)',
    why: 'One visit for each item.',
  },
  {
    code: 'for x in a:\n    total += x\nfor x in a:\n    print(x / total)',
    cost: 'O(n)',
    why: 'One loop after another is 2n steps, and constants don\u2019t count.',
  },
  {
    code: 'seen = set()\nfor x in a:\n    if x in seen:\n        return True\n    seen.add(x)',
    cost: 'O(n)',
    why: 'Looking in a set takes one step on average, so only the loop counts.',
  },
  {
    code: 'a.sort()\nreturn a[0]',
    cost: 'O(n log n)',
    why: 'The sort costs far more than the look-up.',
  },
  {
    code: '# heap holds n items\nwhile heap:\n    print(heappop(heap))',
    cost: 'O(n log n)',
    why: 'n pops, and each one takes about log n steps to tidy the heap.',
  },
  {
    code: '# b is sorted, as long as a\nfor x in a:\n    print(bisect_left(b, x))',
    cost: 'O(n log n)',
    why: 'A binary search costs log n, and it runs n times.',
  },
  {
    code: 'for x in a:\n    for y in a:\n        print(x, y)',
    cost: 'O(n²)',
    why: 'Every item meets every item.',
  },
  {
    code: 'for i in range(n):\n    for j in range(i + 1, n):\n        print(i, j)',
    cost: 'O(n²)',
    why: 'Half of n² still grows like n².',
  },
  {
    code: '# b is a list, as long as a\nfor x in a:\n    if x in b:\n        print(x)',
    cost: 'O(n²)',
    why: '`in` walks along a list, so there is a second loop hiding there.',
  },
  {
    code: 'def f(n):\n    if n == 0: return 1\n    return f(n - 1) + f(n - 1)',
    cost: 'O(2ⁿ)',
    why: 'Every call makes two more, so each extra n doubles the work.',
  },
  {
    code: 'def go(i):\n    if i == n: return\n    go(i + 1)  # take it\n    go(i + 1)  # leave it',
    cost: 'O(2ⁿ)',
    why: 'Take it or leave it, for every item, is every possible subset.',
  },
];

/** Sets of pairs. No two answers in a set are the same. */
export const PAIRS: { ask: string; why: string; pairs: [cue: string, answer: string][] }[] = [
  {
    ask: 'Match each need to its structure',
    why: 'Ask what you do most often, and the structure usually picks itself.',
    pairs: [
      ['Undo the last thing', 'Stack'],
      ['First come, first served', 'Queue'],
      ['Always give me the smallest', 'Heap'],
      ['Have I seen this before?', 'Hash set'],
      ['Words that start with "pre"', 'Trie'],
      ['Roads between cities', 'Graph'],
      ['Jump straight to position 7', 'Array'],
      ['Folders inside folders', 'Tree'],
      ['Are these two in one group?', 'Union find'],
    ],
  },
  {
    ask: 'Match each clue to its pattern',
    why: 'The wording gives it away. Learn the clue and you know where to start.',
    pairs: [
      ['Longest run with at most k zeros', 'Sliding window'],
      ['Sorted list, two numbers that add up', 'Two pointers'],
      ['Fewest moves out of a maze', 'Breadth-first search'],
      ['List every combination', 'Backtracking'],
      ['Slowest speed that still works', 'Binary search'],
      ['How many ways to reach the end', 'Dynamic programming'],
      ['Next taller person in the line', 'Monotonic stack'],
      ['Many sums over parts of one list', 'Prefix sums'],
      ['Courses that need other courses', 'Topological sort'],
    ],
  },
  {
    ask: 'Match each job to its cost',
    why: 'Knowing these six by heart answers most "can it be faster?" questions.',
    pairs: [
      ['Look up a dictionary key', 'O(1)'],
      ['Binary search', 'O(log n)'],
      ['Read a list once', 'O(n)'],
      ['Merge sort', 'O(n log n)'],
      ['Compare every pair', 'O(n²)'],
      ['Try every subset', 'O(2ⁿ)'],
    ],
  },
];
