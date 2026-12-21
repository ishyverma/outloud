#pragma once
#include <bits/stdc++.h>
#include <fcntl.h>
#include <unistd.h>
using namespace std;

struct ListNode {
  int val;
  ListNode* next;
  ListNode(int v = 0, ListNode* n = nullptr) : val(v), next(n) {}
};
struct TreeNode {
  int val;
  TreeNode *left, *right;
  TreeNode(int v = 0, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {}
};

namespace harness {
constexpr size_t LIMIT = 200000;
inline ifstream in;

inline void read(int& x) { in >> x; }
inline void read(bool& x) { int v; in >> v; x = v; }
inline void read(string& s) {
  string hex;
  in >> hex;  // "x" followed by the bytes in hex, so spaces and empty strings survive
  s.clear();
  for (size_t i = 1; i + 1 < hex.size(); i += 2) s += (char)stoi(hex.substr(i, 2), nullptr, 16);
}
template <class T> void read(vector<T>& v) {
  int n;
  in >> n;
  v.resize(n);
  for (auto& x : v) read(x);
}
inline void read(ListNode*& head) {
  vector<int> v;
  read(v);
  head = nullptr;
  for (int i = (int)v.size() - 1; i >= 0; i--) head = new ListNode(v[i], head);
}
inline void read(TreeNode*& root) {
  int n;
  in >> n;
  vector<TreeNode*> a(n);
  for (auto& node : a) {
    string s;
    in >> s;
    node = s == "null" ? nullptr : new TreeNode(stoi(s));
  }
  root = n ? a[0] : nullptr;
  size_t child = 1;
  for (int i = 0; i < n; i++)
    if (a[i]) {
      if (child < a.size()) a[i]->left = a[child++];
      if (child < a.size()) a[i]->right = a[child++];
    }
}

inline void write(string& o, int x) { o += to_string(x); }
inline void write(string& o, bool x) { o += x ? "true" : "false"; }
inline void write(string& o, const string& s) {
  o += '"';
  char b[8];
  for (unsigned char c : s) {
    if (c == '"' || c == '\\') (o += '\\') += (char)c;
    else if (c < 32 || c > 126) { snprintf(b, sizeof b, "\\u%04x", c); o += b; }
    else o += (char)c;
  }
  o += '"';
}
template <class T> void write(string& o, const vector<T>& v) {
  o += '[';
  for (size_t i = 0; i < v.size(); i++) {
    if (i) o += ',';
    write(o, (const T&)v[i]);
  }
  o += ']';
}
inline void write(string& o, ListNode* n) {
  vector<int> v;
  for (; n; n = n->next) {
    v.push_back(n->val);
    if (v.size() > LIMIT) throw runtime_error("The returned list loops back on itself.");
  }
  write(o, v);
}
inline void write(string& o, TreeNode* root) {
  vector<string> v;
  deque<TreeNode*> q{root};
  while (!q.empty()) {
    auto n = q.front();
    q.pop_front();
    v.push_back(n ? to_string(n->val) : "null");
    if (n) { q.push_back(n->left); q.push_back(n->right); }
    if (v.size() > LIMIT) throw runtime_error("The returned tree loops back on itself.");
  }
  while (!v.empty() && v.back() == "null") v.pop_back();
  o += '[';
  for (size_t i = 0; i < v.size(); i++) (o += i ? "," : "") += v[i];
  o += ']';
}

inline void send(const string& line) {
  for (size_t at = 0; at < line.size();) {
    ssize_t n = ::write(3, line.data() + at, line.size() - at);
    if (n <= 0) _exit(1);
    at += n;
  }
}

inline off_t printedFrom = 0;
/** What the learner printed since the last test. */
inline string printed() {
  cout.flush();
  fflush(stdout);
  char buf[2000];
  int fd = open("/work/printed.txt", O_RDONLY);
  if (fd < 0) return "";
  ssize_t n = pread(fd, buf, sizeof buf, printedFrom);
  printedFrom = lseek(fd, 0, SEEK_END);
  close(fd);
  return n > 0 ? string(buf, n) : "";
}

template <class F> bool test(int i, F call) {
  string line = "{\"i\":" + to_string(i);
  bool ok = true;
  try {
    string value;
    double ms = call(value);
    char t[32];
    snprintf(t, sizeof t, "%.4f", ms);
    line += ",\"ms\":" + string(t) + ",\"v\":" + value;
  } catch (const exception& e) {
    line += ",\"err\":";
    write(line, string(e.what()));
    ok = false;
  }
  line += ",\"out\":";
  write(line, printed());
  send(line + "}\n");
  return ok;
}
}  // namespace harness
