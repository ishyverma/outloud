import type { Language, Signature, WireType } from './types.ts';

export const snake = (name: string) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const PY: Record<WireType, string> = {
  int: 'int',
  bool: 'bool',
  string: 'str',
  'int[]': 'list[int]',
  'string[]': 'list[str]',
  'int[][]': 'list[list[int]]',
  ListNode: 'ListNode | None',
  TreeNode: 'TreeNode | None',
};
const JS: Record<WireType, string> = {
  int: 'number',
  bool: 'boolean',
  string: 'string',
  'int[]': 'number[]',
  'string[]': 'string[]',
  'int[][]': 'number[][]',
  ListNode: 'ListNode | null',
  TreeNode: 'TreeNode | null',
};
export const CPP: Record<WireType, string> = {
  int: 'int',
  bool: 'bool',
  string: 'string',
  'int[]': 'vector<int>',
  'string[]': 'vector<string>',
  'int[][]': 'vector<vector<int>>',
  ListNode: 'ListNode*',
  TreeNode: 'TreeNode*',
};
export const JAVA: Record<WireType, string> = {
  int: 'int',
  bool: 'boolean',
  string: 'String',
  'int[]': 'int[]',
  'string[]': 'String[]',
  'int[][]': 'int[][]',
  ListNode: 'ListNode',
  TreeNode: 'TreeNode',
};

const usesNode = (s: Signature, t: WireType) =>
  s.returns === t || s.params.some((p) => p.type === t);

/** The definitions a learner needs to see. The harness supplies the real ones. */
function nodeNotes(s: Signature, mark: string): string {
  const out: string[] = [];
  if (usesNode(s, 'ListNode')) out.push(`${mark} ListNode has fields: val, next`);
  if (usesNode(s, 'TreeNode')) out.push(`${mark} TreeNode has fields: val, left, right`);
  return out.length ? `${out.join('\n')}\n\n` : '';
}

export function starterCode(s: Signature, language: Language): string {
  switch (language) {
    case 'python':
      return `${nodeNotes(s, '#')}def ${snake(s.name)}(${s.params
        .map((p) => `${snake(p.name)}: ${PY[p.type]}`)
        .join(', ')}) -> ${PY[s.returns]}:\n    pass\n`;
    case 'javascript':
      return `${nodeNotes(s, '//')}/**\n${s.params
        .map((p) => ` * @param {${JS[p.type]}} ${p.name}`)
        .join('\n')}\n * @returns {${JS[s.returns]}}\n */\nfunction ${s.name}(${s.params
        .map((p) => p.name)
        .join(', ')}) {\n\n}\n`;
    case 'cpp':
      return `${nodeNotes(s, '//')}class Solution {\npublic:\n    ${CPP[s.returns]} ${s.name}(${s.params
        .map((p) => {
          const byRef = p.type.endsWith(']') || p.type === 'string';
          return `${CPP[p.type]}${byRef ? '&' : ''} ${p.name}`;
        })
        .join(', ')}) {\n\n    }\n};\n`;
    case 'java':
      return `import java.util.*;\n\n${nodeNotes(s, '//')}class Solution {\n    public ${JAVA[s.returns]} ${s.name}(${s.params
        .map((p) => `${JAVA[p.type]} ${p.name}`)
        .join(', ')}) {\n\n    }\n}\n`;
  }
}
