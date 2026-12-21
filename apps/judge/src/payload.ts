import { CPP, JAVA, type Language, type Signature, snake, type WireType } from '@outloud/problems';

/** Plain tokens for C++ and Java, so neither needs a JSON parser. */
function tokens(type: WireType, v: unknown): string {
  switch (type) {
    case 'int':
      return String(v);
    case 'bool':
      return v ? '1' : '0';
    case 'string':
      return `x${Buffer.from(v as string).toString('hex')}`;
    case 'string[]':
      return list(v, (x) => tokens('string', x));
    case 'int[][]':
      return list(v, (row) => tokens('int[]', row));
    default:
      return list(v, String);
  }
}
const list = (v: unknown, one: (x: unknown) => string) =>
  [(v as unknown[]).length, ...(v as unknown[]).map(one)].join(' ');

const READ_JAVA: Record<WireType, string> = {
  int: 'readInt',
  bool: 'readBool',
  string: 'readString',
  'int[]': 'readInts',
  'string[]': 'readStrings',
  'int[][]': 'readGrid',
  ListNode: 'readList',
  TreeNode: 'readTree',
};

/** The files a sandbox needs. Expected answers are never among them. */
export function buildFiles(
  language: Language,
  sig: Signature,
  source: string,
  inputs: unknown[][],
): Record<string, string> {
  if (language === 'python' || language === 'javascript') {
    return {
      [language === 'python' ? 'solution.py' : 'solution.js']: source,
      'job.json': JSON.stringify({
        fn: language === 'python' ? snake(sig.name) : sig.name,
        types: sig.params.map((p) => p.type),
        returns: sig.returns,
        cases: inputs,
      }),
    };
  }
  const cases = inputs
    .map((input) => sig.params.map((p, i) => tokens(p.type, input[i])).join('\n'))
    .join('\n');
  const args = sig.params.map((_, i) => `a${i}`).join(', ');
  if (language === 'cpp') {
    return {
      'solution.cpp': source,
      'cases.txt': `${cases}\n`,
      'main.cpp': `#include "solution.cpp"
int main() {
  harness::in.open("/work/cases.txt");
  for (int i = 0; i < ${inputs.length}; i++) {
${sig.params.map((p, i) => `    ${CPP[p.type]} a${i}; harness::read(a${i});`).join('\n')}
    if (!harness::test(i, [&](string& out) {
      auto start = chrono::steady_clock::now();
      ${CPP[sig.returns]} result = Solution().${sig.name}(${args});
      double ms = chrono::duration<double, milli>(chrono::steady_clock::now() - start).count();
      harness::write(out, result);
      return ms;
    })) break;
  }
  _exit(0);
}
`,
    };
  }
  const isNode = sig.returns === 'ListNode' || sig.returns === 'TreeNode';
  return {
    'Solution.java': source,
    'cases.txt': `${cases}\n`,
    'Main.java': `public class Main {
  public static void main(String[] argv) throws Exception {
    Harness.start(() -> {
      for (int i = 0; i < ${inputs.length}; i++) {
${sig.params.map((p, i) => `        ${JAVA[p.type]} a${i} = Harness.${READ_JAVA[p.type]}();`).join('\n')}
        if (!Harness.test(i, ${isNode}, box -> {
          long start = System.nanoTime();
          ${JAVA[sig.returns]} result = new Solution().${sig.name}(${args});
          long took = System.nanoTime() - start;
          box[0] = result;
          return took;
        })) break;
      }
    });
  }
}
`,
  };
}
