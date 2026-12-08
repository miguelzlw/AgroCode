import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import CodeMirror from '@uiw/react-codemirror';
import { useEffect, useState } from 'react';

const mark = StateEffect.define<{ number: number; kind: 'error' | 'paused' | 'execution' } | null>();
const markedLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, transaction) {
    if (transaction.docChanged) value = Decoration.none;
    for (const effect of transaction.effects) {
      if (effect.is(mark)) {
        if (!effect.value || effect.value.number > transaction.state.doc.lines) return Decoration.none;
        const line = transaction.state.doc.line(effect.value.number);
        return Decoration.set([Decoration.line({ attributes: {
          class: `code-${effect.value.kind}-line`,
          'data-program-line': String(effect.value.number),
        } }).range(line.from)]);
      }
    }
    return value;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const hortaTheme = EditorView.theme({
  '&': { height: '100%', color: '#d7e6d9', backgroundColor: 'transparent' },
  '.cm-scroller': { fontFamily: 'var(--mono)', fontSize: '13px', lineHeight: '1.98', overscrollBehavior: 'contain' },
  '.cm-content': { padding: '16px 0', caretColor: '#cdf7a5' },
  '.cm-line': { padding: '0 10px 0 12px' },
  '.cm-gutters': { background: 'transparent', border: '0', color: '#7e9286', minWidth: '40px' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 12px' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#24352b4a' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#d4fbb5' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: '#3f5947' },
  '.cm-matchingBracket': { backgroundColor: '#486344' },
}, { dark: true });

const extensions = [python(), markedLine, EditorView.contentAttributes.of({ 'aria-label': 'Editor Python' }), syntaxHighlighting(HighlightStyle.define([
  { tag: tags.comment, color: '#90a99a', fontStyle: 'italic' },
  { tag: [tags.keyword, tags.operatorKeyword, tags.bool], color: '#f4b480' },
  { tag: [tags.name, tags.variableName, tags.function(tags.variableName)], color: '#bdeba0' },
  { tag: [tags.paren, tags.punctuation, tags.operator], color: '#c0d0c6' },
  { tag: [tags.string, tags.number], color: '#e8c673' },
]))];
const editorSetup = { foldGutter: false, highlightSelectionMatches: false, autocompletion: false };

export function CodeEditor({ code, onChange, activeLine, errorLine, busy, paused }: {
  code: string; onChange: (value: string) => void; activeLine: number | null; errorLine: number | null; busy: boolean; paused: boolean;
}) {
  const [view, setView] = useState<EditorView | null>(null);

  useEffect(() => {
    if (!view) return;
    const number = errorLine ?? activeLine;
    const valid = number !== null && number <= view.state.doc.lines && number >= 1;
    const kind = errorLine !== null ? 'error' : paused ? 'paused' : 'execution';
    view.dispatch({ effects: [
      mark.of(valid ? { number, kind } : null),
      ...(valid ? [EditorView.scrollIntoView(view.state.doc.line(number).from, { y: 'nearest', yMargin: 12 })] : []),
    ] });
  }, [view, activeLine, errorLine, paused]);

  return <CodeMirror
    value={code}
    onChange={onChange}
    onCreateEditor={setView}
    theme={hortaTheme}
    extensions={extensions}
    readOnly={busy}
    height="100%"
    className="source-editor"
    aria-label="Editor Python"
    basicSetup={editorSetup}
  />;
}
