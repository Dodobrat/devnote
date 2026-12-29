import { selectLine, selectLineDown } from "@codemirror/commands";
import {
  type Command,
  type EditorView,
  type Extension,
  Prec,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";

import { createKeymap } from "./create-keymap";

const addCursor =
  (direction: "up" | "down"): Command =>
  (view) => {
    let { selection } = view.state;
    for (const range of selection.ranges)
      selection = selection.addRange(
        view.moveVertically(range, direction === "down"),
      );
    view.dispatch({ selection });
    return true;
  };

// The line of the cursor first, then one more line each time.
function selectNextLine(view: EditorView) {
  const { doc, selection } = view.state;
  const { from, to, empty } = selection.main;
  if (empty) return selectLine(view);

  const lastLine = doc.lineAt(to);
  if (from !== doc.lineAt(from).from || to !== lastLine.to)
    return selectLineDown(view);

  const nextLine = doc.line(Math.min(lastLine.number + 1, doc.lines));
  view.dispatch({ selection: { anchor: from, head: nextLine.to } });
  return true;
}

const doNothing: Command = () => true;

export const editorKeyBindings: Extension = [
  createKeymap([
    {
      key: EDITOR_KEYS.addCursorAbove,
      linux: "Shift-Alt-ArrowUp",
      run: addCursor("up"),
      preventDefault: true,
    },
    {
      key: EDITOR_KEYS.addCursorBelow,
      linux: "Shift-Alt-ArrowDown",
      run: addCursor("down"),
      preventDefault: true,
    },
    { key: EDITOR_KEYS.selectLine, run: selectNextLine, preventDefault: true },
  ]),
  // Over the default one: the app's own shortcut for a new note.
  Prec.high(createKeymap([{ key: "Mod-Enter", run: doNothing }])),
];
