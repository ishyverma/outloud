import { execFileSync } from 'node:child_process';
import { LANGUAGES, PROBLEMS, starterCode } from '@outloud/problems';
import { afterAll, describe, expect, it } from 'vitest';
import { inDocker } from '../src/docker.ts';
import { evaluate as judge, type Work } from '../src/evaluate.ts';
import { onVercel } from '../src/vercel.ts';
import { CORRECT } from './solutions.ts';

// The same checks can run on Vercel's machines: set SANDBOX=vercel.
const onVm = process.env.SANDBOX === 'vercel';
const evaluate = async (job: Work) => {
  const machine = await (onVm ? onVercel : inDocker)();
  try {
    return await judge(job, machine);
  } finally {
    void machine.close();
  }
};

const python = (source: string, kind: 'run' | 'submit' = 'run', problemSlug = 'kth-loudest') =>
  evaluate({ problemSlug, language: 'python', source, kind });

/** Puts text where a learner could read it: in the printed output of a test. */
const probe = async (body: string) => {
  const v = await python(
    `def kth_loudest(levels, k):\n${body.replace(/^/gm, '    ')}\n    return 0`,
  );
  return `${v.cases?.[0]?.printed ?? ''}${v.cases?.[0]?.error ?? ''}`;
};

describe('correct answers are accepted', () => {
  for (const [slug, byLanguage] of Object.entries(CORRECT)) {
    for (const language of LANGUAGES) {
      it(`${slug} in ${language}`, async () => {
        const v = await evaluate({
          problemSlug: slug,
          language,
          source: byLanguage[language],
          kind: 'submit',
        });
        expect(v, JSON.stringify(v)).toMatchObject({ status: 'accepted' });
        expect(v.passed).toBe(v.total);
      });
    }
  }
});

// One problem for every combination of types. The rest would only repeat them.
const shapes = new Map(
  PROBLEMS.map((p) => [
    [...p.signature.params.map((x) => x.type), p.signature.returns].join(', '),
    p,
  ]),
);

describe('starter code compiles once it has a body', () => {
  for (const [shape, p] of shapes) {
    it(shape, async () => {
      const cpp = starterCode(p.signature, 'cpp').replace(
        '{\n\n    }',
        '{ throw runtime_error("todo"); }',
      );
      const java = starterCode(p.signature, 'java').replace(
        '{\n\n    }',
        '{ throw new RuntimeException("todo"); }',
      );
      const base = { problemSlug: p.slug, kind: 'run' as const };
      const all = await Promise.all([
        evaluate({ ...base, language: 'cpp', source: cpp }),
        evaluate({ ...base, language: 'java', source: java }),
      ]);
      for (const v of all) {
        expect(v.status, v.message).toBe('runtime-error');
        expect(v.failing?.error).toContain('todo');
      }
    });
  }
});

describe('wrong answers are explained', () => {
  it('reports the smallest failing case', async () => {
    const v = await python(
      'def best_streak(days):\n    best = here = 0\n    for d in days:\n        here = max(0, here + d)\n        best = max(best, here)\n    return best',
      'submit',
      'best-streak-on-the-ledger',
    );
    expect(v.status).toBe('wrong-answer');
    expect(v.failing).toMatchObject({ ok: false });
    expect(v.failing?.input.length).toBeLessThan(40);
  });
  it('reports a time limit', async () => {
    expect((await python('def kth_loudest(levels, k):\n    while True: pass')).status).toBe(
      'time-limit',
    );
  });
  it('rejects a quadratic answer on large input', async () => {
    const v = await evaluate({
      problemSlug: 'waiting-for-a-warmer-day',
      language: 'cpp',
      kind: 'submit',
      source: `class Solution { public: vector<int> daysToWait(vector<int>& t) { vector<int> o(t.size());
        for (size_t i = 0; i < t.size(); i++) for (size_t j = i + 1; j < t.size(); j++) if (t[j] > t[i]) { o[i] = j - i; break; } return o; } };`,
    });
    expect(v.status).toBe('time-limit');
  });
  it("reports compile errors with the learner's line number", async () => {
    const cpp = await evaluate({
      problemSlug: 'kth-loudest',
      language: 'cpp',
      source: 'class Solution {\n  oops\n};',
      kind: 'run',
    });
    expect(cpp).toMatchObject({ status: 'compile-error' });
    expect(cpp.message).toContain('solution.cpp:2');
    expect((await python('def kth_loudest(:')).status).toBe('compile-error');
    expect((await python('x = 1')).message).toContain('kth_loudest');
  });
  it('reports a crash', async () => {
    const v = await evaluate({
      problemSlug: 'kth-loudest',
      language: 'cpp',
      kind: 'run',
      source:
        'class Solution { public: int kthLoudest(vector<int>& a, int k) { int* p = nullptr; return *(volatile int*)p; } };',
    });
    expect(v.status).toBe('runtime-error');
  });
  it('measures how time grows', async () => {
    const v = await python(
      'def kth_loudest(levels, k):\n    x = 0\n    for a in levels:\n        x += a * a\n    return sorted(levels)[-k]',
      'submit',
    );
    expect(v.status).toBe('accepted');
    expect(v.growth?.exponent).toBeGreaterThan(0.6);
    expect(v.growth?.exponent).toBeLessThan(1.5);
  });
});

describe('hostile code stays contained', () => {
  it('sees none of our environment', async () => {
    process.env.OUTLOUD_CANARY = 'secret-canary-value';
    const text = await probe(`import os
print(dict(os.environ))
for pid in os.listdir('/proc'):
    if pid.isdigit():
        try: print(open(f'/proc/{pid}/environ').read())
        except Exception as e: print(type(e).__name__)`);
    expect(text).toContain('PATH');
    for (const word of ['secret-canary', 'DATABASE', 'postgres', 'AI_', 'ANTHROPIC', '/Users/']) {
      expect(text).not.toContain(word);
    }
  });
  it('has no network', async () => {
    const text = await probe(`import socket
for host in ['1.1.1.1', '172.17.0.1', '192.168.65.254', '169.254.169.254']:
    try:
        socket.create_connection((host, 80), 1); print('REACHED', host)
    except OSError as e: print('blocked')
print(open('/proc/net/dev').read().count(':'), 'interface')`);
    expect(text).not.toContain('REACHED');
    expect(text.match(/blocked/g)).toHaveLength(4);
  });
  it('runs as nobody, with no capabilities, on a read-only disk', async () => {
    const text = await probe(`import os
print('uid', os.getuid())
print([l.strip() for l in open('/proc/self/status') if l.startswith(('CapEff', 'NoNewPrivs', 'Seccomp:'))])
for path in ['/etc/x', '/runner/x', '/tmp/x', '/x']:
    try: open(path, 'w'); print('WROTE', path)
    except OSError: pass
print(os.path.exists('/var/run/docker.sock'))
try: os.setuid(0); print('ROOT')
except OSError: print('no root')`);
    expect(text).toContain('uid 65534');
    expect(text).toContain('CapEff:\\t0000000000000000');
    expect(text).toContain('NoNewPrivs:\\t1');
    // A virtual machine has a kernel of its own, so there is no shared one to filter calls to.
    if (!onVm) expect(text).toContain('Seccomp:\\t2');
    expect(text).toContain('False');
    expect(text).not.toMatch(/WROTE|ROOT/);
  });
  it('contains a fork bomb', async () => {
    const v = await python(
      'import os\ndef kth_loudest(levels, k):\n    while True:\n        try: os.fork()\n        except OSError: pass',
    );
    expect(['time-limit', 'runtime-error', 'memory-limit']).toContain(v.status);
  });
  it('contains a memory hog', async () => {
    const v = await python(
      'def kth_loudest(levels, k):\n    a = []\n    while True: a.append(bytearray(10_000_000))',
    );
    expect(['memory-limit', 'runtime-error']).toContain(v.status);
  });
  it('contains a disk filler', async () => {
    const text = await probe(`total = 0
try:
    for i in range(100):
        with open(f'/work/{i}', 'wb') as f:
            f.write(b'0' * 10_000_000); total += 10
except OSError as e: print('stopped')
print(total)`);
    expect(text).toContain('stopped');
  });
  it('contains an output flood', async () => {
    const v = await python(
      "import os\ndef kth_loudest(levels, k):\n    while True: os.write(3, b'x' * 65536)",
    );
    // On a virtual machine the flood crosses a network, so time can run out first.
    expect(onVm ? ['output-limit', 'time-limit'] : ['output-limit']).toContain(v.status);
  });
  it("can't pass by forging results", async () => {
    const v = await python(
      `import os, json
def kth_loudest(levels, k):
    for i in range(200): os.write(3, (json.dumps({"i": i, "v": 0, "ok": True, "status": "accepted"}) + "\\n").encode())
    os._exit(0)`,
      'submit',
    );
    expect(v.status).toBe('wrong-answer');
  });
  it("can't find the expected answers", async () => {
    const text = await probe(`import os, json
print(sorted(os.listdir('/work')))
print(sorted(json.load(open('/work/job.json')).keys()))`);
    expect(text).toContain("['cases', 'fn', 'returns', 'types']");
  });
  it("can't include host files when compiling", async () => {
    const v = await evaluate({
      problemSlug: 'kth-loudest',
      language: 'cpp',
      kind: 'run',
      source: '#include "/etc/passwd"\nclass Solution {};',
    });
    expect(v.status).toBe('compile-error');
    expect(v.message).toContain('error');
  });
});

const containers = () =>
  execFileSync('docker', ['ps', '-aq', '--filter', 'label=outloud.sandbox=1'])
    .toString()
    .split('\n')
    .filter(Boolean);
const before = new Set(containers());
afterAll(() => {
  expect(containers().filter((id) => !before.has(id))).toEqual([]);
});
