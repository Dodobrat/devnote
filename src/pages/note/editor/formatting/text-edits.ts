import { snippet } from "@codemirror/autocomplete";
import type {
  ChangeSpec,
  Command,
  EditorState,
  EditorView,
} from "@uiw/react-codemirror";

import type { TextRange } from "../syntax-tree";

// The range without the spaces at its start and end.
export function trimRange({
  state,
  range: { from, to },
}: {
  state: EditorState;
  range: TextRange;
}): TextRange {
  const text = state.sliceDoc(from, to);
  const start = from + text.length - text.trimStart().length;
  return { from: start, to: Math.max(start, from + text.trimEnd().length) };
}

export function dispatchChanges({
  view,
  changes: specs,
}: {
  view: EditorView;
  changes: ChangeSpec;
}) {
  const changes = view.state.changes(specs);
  view.dispatch({
    changes,
    // After what is inserted at the cursor.
    selection: view.state.selection.map(changes, 1),
    scrollIntoView: true,
    userEvent: "input",
  });
}

export function insertSnippet(template: string): Command {
  return (view) => {
    const { from, to } = view.state.selection.main;
    snippet(template)(view, null, from, to);
    return true;
  };
}

// What goes between a line and a block that is added at its end.
export function getSpaceBeforeBlock(
  { doc }: EditorState,
  line: ReturnType<EditorState["doc"]["lineAt"]>,
) {
  if (line.text.trim()) return "\n\n";
  const hasTextAbove = line.number > 1 && doc.line(line.number - 1).text.trim();
  return hasTextAbove ? "\n" : "";
}

// On lines of its own, with an empty one before it: a rule right under a text would make that text a heading.
export function insertBlock(template: string): Command {
  return (view) => {
    const { state } = view;
    const line = state.doc.lineAt(state.selection.main.to);
    const before = getSpaceBeforeBlock(state, line);
    snippet(`${before}${template}`)(view, null, line.to, line.to);
    return true;
  };
}
