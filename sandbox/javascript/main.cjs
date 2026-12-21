const fs = require('node:fs');
const vm = require('node:vm');
const { inspect } = require('node:util');

function send(obj) {
  let data = Buffer.from(`${JSON.stringify(obj)}\n`);
  while (data.length) {
    try {
      data = data.subarray(fs.writeSync(3, data));
    } catch (e) {
      if (e.code !== 'EAGAIN') throw e;
    }
  }
}

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}
class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
const LIMIT = 200_000;
const decode = {
  ListNode: (a) => a.reduceRight((next, v) => new ListNode(v, next), null),
  TreeNode: (a) => {
    if (!a.length) return null;
    const root = new TreeNode(a[0]);
    const queue = [root];
    let i = 1;
    for (const node of queue) {
      if (i >= a.length) break;
      for (const side of ['left', 'right']) {
        const v = a[i++];
        if (v === null || v === undefined) continue;
        node[side] = new TreeNode(v);
        queue.push(node[side]);
      }
    }
    return root;
  },
};
const encode = {
  ListNode: (node) => {
    const out = [];
    for (let n = node; n; n = n.next) {
      out.push(n.val);
      if (out.length > LIMIT) throw new Error('The returned list loops back on itself.');
    }
    return out;
  },
  TreeNode: (root) => {
    const out = [];
    const queue = [root];
    for (const n of queue) {
      out.push(n ? n.val : null);
      if (n) queue.push(n.left, n.right);
      if (out.length > LIMIT) throw new Error('The returned tree loops back on itself.');
    }
    while (out.length && out.at(-1) === null) out.pop();
    return out;
  },
};

const trace = (e) => {
  const lines = String(e?.stack ?? e).split('\n');
  return lines
    .filter((l) => !l.includes('/runner/') && !l.includes('node:'))
    .slice(0, 8)
    .join('\n')
    .slice(0, 2000);
};

const job = JSON.parse(fs.readFileSync('/work/job.json', 'utf8'));
let printed = '';
const print = (...args) => {
  if (printed.length < 2000)
    printed += `${args.map((a) => (typeof a === 'string' ? a : inspect(a))).join(' ')}\n`;
};
Object.assign(globalThis, { ListNode, TreeNode });
Object.assign(console, { log: print, info: print, debug: print, warn: print, error: print });

let fn;
try {
  const source = fs.readFileSync('/work/solution.js', 'utf8');
  fn = vm.runInThisContext(`${source}\n;typeof ${job.fn} === 'function' ? ${job.fn} : undefined`, {
    filename: 'solution.js',
  });
  if (!fn) throw new Error(`Define a function called ${job.fn}`);
} catch (e) {
  send({ phase: 'compile-error', text: trace(e) });
  process.exit(0);
}
send({ phase: 'ready' });
for (const [i, input] of job.cases.entries()) {
  const args = input.map((v, k) => decode[job.types[k]]?.(v) ?? (decode[job.types[k]] ? null : v));
  printed = '';
  try {
    const start = performance.now();
    let value = fn(...args);
    const ms = performance.now() - start;
    if (encode[job.returns]) value = encode[job.returns](value);
    send({ i, v: value === undefined ? null : value, ms, out: printed });
  } catch (e) {
    send({ i, err: trace(e), out: printed });
    break;
  }
}
process.exit(0);
