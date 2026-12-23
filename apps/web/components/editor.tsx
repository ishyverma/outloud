'use client';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import type { Language } from '@outloud/problems/shared';
import CodeMirror, {
  Decoration,
  type DecorationSet,
  EditorView,
  GutterMarker,
  gutterLineClass,
  keymap,
  Prec,
  RangeSet,
  type ReactCodeMirrorRef,
  StateEffect,
  StateField,
} from '@uiw/react-codemirror';
import { useEffect, useMemo, useRef } from 'react';

const language = { python, javascript, cpp, java };

// The colours are variables, so the editor changes with the theme.
const look = EditorView.theme({
  '&': { fontSize: '14px', height: '100%', color: 'var(--code)', backgroundColor: 'transparent' },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: '1.75',
    fontVariantLigatures: 'none',
  },
  '.cm-content': { padding: '12px 0', caretColor: 'var(--text)' },
  '.cm-line': { padding: '0 20px 0 12px' },
  '.cm-cursor': { borderLeftColor: 'var(--text)', borderLeftWidth: '1.5px' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--faint)' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 16px 0 20px', minWidth: '58px' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' },
  '.cm-activeLineGutter': { color: 'var(--soft)' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--code-type) 26%, transparent) !important',
  },
  '.cm-selectionMatch': { backgroundColor: 'var(--raised)' },
  '&.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--raised)',
    outline: '1px solid var(--faint)',
  },
  '.cm-line.cm-pointed': { backgroundColor: 'var(--bad-tint)' },
  '.cm-gutterElement.cm-pointed': {
    backgroundColor: 'var(--bad-tint)',
    color: 'var(--bad)',
    boxShadow: 'inset 2px 0 var(--bad)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--panel)',
    border: '1px solid var(--line)',
    borderRadius: '8px',
    color: 'var(--text)',
    overflow: 'hidden',
  },
  '.cm-tooltip-autocomplete ul li[aria-selected]': {
    backgroundColor: 'var(--raised)',
    color: 'var(--text)',
  },
  '.cm-panels': { backgroundColor: 'var(--panel)', color: 'var(--text)' },
});
const colors = syntaxHighlighting(
  HighlightStyle.define([
    { tag: t.controlKeyword, color: 'var(--code-flow)' },
    {
      tag: [t.keyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier],
      color: 'var(--code-key)',
    },
    {
      tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.variableName)],
      color: 'var(--code-name)',
    },
    { tag: [t.typeName, t.className, t.standard(t.name)], color: 'var(--code-type)' },
    { tag: [t.number, t.bool, t.null, t.self, t.string], color: 'var(--code-value)' },
    { tag: [t.comment, t.meta], color: 'var(--soft)' },
  ]),
);

/** The lines the tutor is talking about. Editing clears them. */
type Lines = [from: number, to: number] | undefined;
const point = StateEffect.define<Lines>();
const lineMark = Decoration.line({ class: 'cm-pointed' });
const numberMark = new (class extends GutterMarker {
  override elementClass = 'cm-pointed';
})();
const pointed = StateField.define<{ lines: DecorationSet; numbers: RangeSet<GutterMarker> }>({
  create: () => ({ lines: Decoration.none, numbers: RangeSet.empty }),
  update(now, tr) {
    const effect = tr.effects.find((e) => e.is(point));
    if (!effect) return tr.docChanged ? this.create(tr.state) : now;
    const at: number[] = [];
    const [from, to] = (effect.value as Lines) ?? [1, 0];
    for (let n = Math.max(1, from); n <= Math.min(to, tr.state.doc.lines); n++)
      at.push(tr.state.doc.line(n).from);
    return {
      lines: Decoration.set(at.map((x) => lineMark.range(x))),
      numbers: RangeSet.of(at.map((x) => numberMark.range(x))),
    };
  },
  provide: (f) => [
    EditorView.decorations.from(f, (v) => v.lines),
    gutterLineClass.from(f, (v) => v.numbers),
  ],
});

export default function Editor(props: {
  value: string;
  lang: Language;
  lines: Lines;
  onChange: (v: string) => void;
  onRun: () => void;
  onSubmit: () => void;
}) {
  const cm = useRef<ReactCodeMirrorRef>(null);
  const actions = useRef(props);
  useEffect(() => {
    actions.current = props;
  });
  useEffect(() => {
    const view = cm.current?.view;
    if (!view) return;
    const effects: StateEffect<unknown>[] = [point.of(props.lines)];
    if (props.lines && props.lines[0] <= view.state.doc.lines)
      effects.push(
        EditorView.scrollIntoView(view.state.doc.line(Math.max(1, props.lines[0])).from, {
          y: 'nearest',
          yMargin: 60,
        }),
      );
    view.dispatch({ effects });
  }, [props.lines]);
  const act = (name: 'onRun' | 'onSubmit') => {
    actions.current[name]();
    return true;
  };
  const extensions = useMemo(
    () => [
      look,
      colors,
      pointed,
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
      ref={cm}
      value={props.value}
      onChange={props.onChange}
      extensions={extensions}
      theme="none"
      height="100%"
      className="h-full"
      basicSetup={{ tabSize: 4, foldGutter: false }}
      // Escape then Tab leaves the editor, so keyboard users aren't trapped.
      indentWithTab
    />
  );
}
