'use client';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import type { Language } from '@outloud/problems/shared';
import CodeMirror, { EditorView, keymap, Prec } from '@uiw/react-codemirror';
import { useEffect, useMemo, useRef } from 'react';

const language = { python, javascript, cpp, java };
const look = EditorView.theme({
  '&': { fontSize: '14px', height: '100%', backgroundColor: '#fff' },
  '.cm-scroller': {
    fontFamily: 'var(--font-code)',
    lineHeight: '1.6',
    fontVariantLigatures: 'none',
  },
  '.cm-gutters': { backgroundColor: '#fff', border: 'none', color: '#6c7a73' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#f1f5f2' },
  '&.cm-focused': { outline: 'none' },
});

export default function Editor(props: {
  value: string;
  lang: Language;
  onChange: (v: string) => void;
  onRun: () => void;
  onSubmit: () => void;
}) {
  const actions = useRef(props);
  useEffect(() => {
    actions.current = props;
  });
  const act = (name: 'onRun' | 'onSubmit') => {
    actions.current[name]();
    return true;
  };
  const extensions = useMemo(
    () => [
      look,
      language[props.lang](),
      Prec.highest(
        keymap.of([
          { key: 'Mod-Enter', run: () => act('onRun') },
          { key: 'Shift-Mod-Enter', run: () => act('onSubmit') },
        ]),
      ),
      EditorView.contentAttributes.of({ 'aria-label': 'Your code' }),
    ],
    [props.lang],
  );
  return (
    <CodeMirror
      value={props.value}
      onChange={props.onChange}
      extensions={extensions}
      height="100%"
      className="h-full"
      basicSetup={{ tabSize: 4, foldGutter: false }}
      // Escape then Tab leaves the editor, so keyboard users aren't trapped.
      indentWithTab
    />
  );
}
