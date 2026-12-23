import type { Language } from '@outloud/problems';

/** Correct answers covering every type that crosses into a sandbox. */
export const CORRECT: Record<string, Record<Language, string>> = {
  'spend-the-gift-card': {
    python: `def spend_gift_card(prices, budget):
    seen = {}
    for i, p in enumerate(prices):
        if budget - p in seen:
            return [seen[budget - p], i]
        seen[p] = i
    return []`,
    javascript: `const spendGiftCard = (prices, budget) => {
  const seen = new Map();
  for (let i = 0; i < prices.length; i++) {
    if (seen.has(budget - prices[i])) return [i, seen.get(budget - prices[i])];
    seen.set(prices[i], i);
  }
  return [];
}`,
    cpp: `class Solution { public:
  vector<int> spendGiftCard(vector<int>& prices, int budget) {
    unordered_map<int,int> seen;
    for (int i = 0; i < (int)prices.size(); i++) {
      auto it = seen.find(budget - prices[i]);
      if (it != seen.end()) return {it->second, i};
      seen[prices[i]] = i;
    }
    return {};
  }
};`,
    java: `import java.util.*;
class Solution {
  public int[] spendGiftCard(int[] prices, int budget) {
    Map<Integer,Integer> seen = new HashMap<>();
    for (int i = 0; i < prices.length; i++) {
      Integer j = seen.get(budget - prices[i]);
      if (j != null) return new int[]{j, i};
      seen.put(prices[i], i);
    }
    return new int[0];
  }
}`,
  },
  'turn-the-convoy-around': {
    python: `def turn_around(head):
    prev = None
    while head:
        head.next, prev, head = prev, head, head.next
    return prev`,
    javascript: `function turnAround(head) {
  let prev = null;
  while (head) [head.next, prev, head] = [prev, head, head.next];
  return prev;
}`,
    cpp: `class Solution { public:
  ListNode* turnAround(ListNode* head) {
    ListNode* prev = nullptr;
    while (head) { auto next = head->next; head->next = prev; prev = head; head = next; }
    return prev;
  }
};`,
    java: `class Solution {
  public ListNode turnAround(ListNode head) {
    ListNode prev = null;
    while (head != null) { ListNode next = head.next; head.next = prev; prev = head; head = next; }
    return prev;
  }
}`,
  },
  'is-the-index-intact': {
    python: `def index_intact(root, lo=float('-inf'), hi=float('inf')):
    return root is None or (lo < root.val < hi and index_intact(root.left, lo, root.val) and index_intact(root.right, root.val, hi))`,
    javascript: `function indexIntact(root, lo = -Infinity, hi = Infinity) {
  return !root || (lo < root.val && root.val < hi && indexIntact(root.left, lo, root.val) && indexIntact(root.right, root.val, hi));
}`,
    cpp: `class Solution {
  bool ok(TreeNode* n, long lo, long hi) { return !n || (lo < n->val && n->val < hi && ok(n->left, lo, n->val) && ok(n->right, n->val, hi)); }
public: bool indexIntact(TreeNode* root) { return ok(root, LONG_MIN, LONG_MAX); }
};`,
    java: `class Solution {
  boolean ok(TreeNode n, long lo, long hi) { return n == null || (lo < n.val && n.val < hi && ok(n.left, lo, n.val) && ok(n.right, n.val, hi)); }
  public boolean indexIntact(TreeNode root) { return ok(root, Long.MIN_VALUE, Long.MAX_VALUE); }
}`,
  },
  'one-room-many-bookings': {
    python: `def combine_bookings(bookings):
    out = []
    for s, e in sorted(bookings):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`,
    javascript: `function combineBookings(bookings) {
  const out = [];
  for (const [s, e] of bookings.sort((a, b) => a[0] - b[0])) {
    if (out.length && s <= out.at(-1)[1]) out.at(-1)[1] = Math.max(out.at(-1)[1], e);
    else out.push([s, e]);
  }
  return out;
}`,
    cpp: `class Solution { public:
  vector<vector<int>> combineBookings(vector<vector<int>>& b) {
    sort(b.begin(), b.end());
    vector<vector<int>> out;
    for (auto& x : b) if (!out.empty() && x[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], x[1]); else out.push_back(x);
    return out;
  }
};`,
    java: `import java.util.*;
class Solution {
  public int[][] combineBookings(int[][] b) {
    Arrays.sort(b, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] x : b) {
      int[] last = out.isEmpty() ? null : out.get(out.size() - 1);
      if (last != null && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else out.add(x);
    }
    return out.toArray(new int[0][]);
  }
}`,
  },
  'split-the-hashtag': {
    python: `def can_split(tag, words):
    dict_ = set(words)
    ok = [True] + [False] * len(tag)
    for i in range(1, len(tag) + 1):
        ok[i] = any(ok[j] and tag[j:i] in dict_ for j in range(max(0, i - 20), i))
    return ok[-1]`,
    javascript: `function canSplit(tag, words) {
  const ok = [true];
  for (let i = 1; i <= tag.length; i++) ok[i] = words.some((w) => i >= w.length && ok[i - w.length] && tag.startsWith(w, i - w.length));
  return ok[tag.length];
}`,
    cpp: `class Solution { public:
  bool canSplit(string& tag, vector<string>& words) {
    vector<char> ok(tag.size() + 1); ok[0] = 1;
    for (size_t i = 1; i <= tag.size(); i++) for (auto& w : words)
      if (i >= w.size() && ok[i - w.size()] && tag.compare(i - w.size(), w.size(), w) == 0) ok[i] = 1;
    return ok.back();
  }
};`,
    java: `class Solution {
  public boolean canSplit(String tag, String[] words) {
    boolean[] ok = new boolean[tag.length() + 1]; ok[0] = true;
    for (int i = 1; i <= tag.length(); i++) for (String w : words)
      if (i >= w.length() && ok[i - w.length()] && tag.startsWith(w, i - w.length())) ok[i] = true;
    return ok[tag.length()];
  }
}`,
  },
  'mirror-the-mobile': {
    python: `def mirror_mobile(root):
    if root:
        root.left, root.right = mirror_mobile(root.right), mirror_mobile(root.left)
    return root
`,
    javascript: `function mirrorMobile(root) {
  if (root) [root.left, root.right] = [mirrorMobile(root.right), mirrorMobile(root.left)];
  return root;
}`,
    cpp: `class Solution {
public:
    TreeNode* mirrorMobile(TreeNode* root) {
        if (!root) return root;
        swap(root->left, root->right);
        mirrorMobile(root->left);
        mirrorMobile(root->right);
        return root;
    }
};`,
    java: `class Solution {
    public TreeNode mirrorMobile(TreeNode root) {
        if (root == null) return null;
        TreeNode left = mirrorMobile(root.right);
        root.right = mirrorMobile(root.left);
        root.left = left;
        return root;
    }
}`,
  },
  'merge-the-bookings': {
    python: `def merge_bookings(bookings):
    out = []
    for s, e in sorted(bookings):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
`,
    javascript: `function mergeBookings(bookings) {
  const out = [];
  for (const [s, e] of bookings.sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}`,
    cpp: `class Solution {
public:
    vector<vector<int>> mergeBookings(vector<vector<int>>& bookings) {
        sort(bookings.begin(), bookings.end());
        vector<vector<int>> out;
        for (auto& b : bookings) {
            if (!out.empty() && b[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], b[1]);
            else out.push_back(b);
        }
        return out;
    }
};`,
    java: `import java.util.*;

class Solution {
    public int[][] mergeBookings(int[][] bookings) {
        Arrays.sort(bookings, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] b : bookings) {
            int[] last = out.isEmpty() ? null : out.get(out.size() - 1);
            if (last != null && b[0] <= last[1]) last[1] = Math.max(last[1], b[1]);
            else out.add(b);
        }
        return out.toArray(new int[0][]);
    }
}`,
  },
  'all-tidy-brackets': {
    python: `def all_tidy(pairs):
    out = []
    def go(s, o, c):
        if len(s) == 2 * pairs:
            out.append(s)
        if o < pairs:
            go(s + "(", o + 1, c)
        if c < o:
            go(s + ")", o, c + 1)
    go("", 0, 0)
    return out
`,
    javascript: `function allTidy(pairs) {
  const out = [];
  const go = (s, o, c) => {
    if (s.length === 2 * pairs) out.push(s);
    if (o < pairs) go(s + "(", o + 1, c);
    if (c < o) go(s + ")", o, c + 1);
  };
  go("", 0, 0);
  return out;
}`,
    cpp: `class Solution {
    vector<string> out;
    void go(string s, int o, int c, int n) {
        if ((int)s.size() == 2 * n) out.push_back(s);
        if (o < n) go(s + "(", o + 1, c, n);
        if (c < o) go(s + ")", o, c + 1, n);
    }
public:
    vector<string> allTidy(int pairs) {
        out.clear();
        go("", 0, 0, pairs);
        return out;
    }
};`,
    java: `import java.util.*;

class Solution {
    private void go(List<String> out, String s, int o, int c, int n) {
        if (s.length() == 2 * n) out.add(s);
        if (o < n) go(out, s + "(", o + 1, c, n);
        if (c < o) go(out, s + ")", o, c + 1, n);
    }
    public String[] allTidy(int pairs) {
        List<String> out = new ArrayList<>();
        go(out, "", 0, 0, pairs);
        return out.toArray(new String[0]);
    }
}`,
  },
};
