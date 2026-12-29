import { toggleBlockComment, toggleComment } from "@codemirror/commands";
import type { Command, EditorState } from "@uiw/react-codemirror";

import {
  findCodeBlock,
  findNodeAround,
  type NodeName,
  type TextRange,
} from "../syntax-tree";
import { insertSnippet } from "./text-edits";

// In a line, and on lines of its own.
const COMMENT_NODES = [
  "Comment",
  "CommentBlock",
] as const satisfies readonly NodeName[];
const COMMENT_END = "-->";

// A comment is one of HTML, `<!-- text -->`, which every app that shows markdown leaves out.
export function findCommentAround({
  state,
  range,
}: {
  state: EditorState;
  range: TextRange;
}) {
  return findNodeAround({ state, range, names: COMMENT_NODES });
}

// The marks of a comment, each with the space beside it. One on lines of its own can have more after its end, which is not hidden, and
// one that is not closed goes on to the end of the note.
export function getCommentMarks({
  state,
  comment: { from, to },
}: {
  state: EditorState;
  comment: TextRange;
}) {
  const text = state.sliceDoc(from, to);
  const openEnd = /^<!--[ \t]?/.exec(text)?.[0].length ?? 0;
  const endIndex = text.indexOf(COMMENT_END, openEnd);
  if (endIndex < 0)
    return { open: { from, to: from + openEnd }, close: { from: to, to } };
  const hasSpace =
    endIndex > openEnd && /[ \t]/.test(text.charAt(endIndex - 1));
  return {
    open: { from, to: from + openEnd },
    close: {
      from: from + endIndex - (hasSpace ? 1 : 0),
      to: from + endIndex + COMMENT_END.length,
    },
  };
}

// The selected text, or the line of the cursor. CodeMirror's own command always takes whole lines, and would put a comment around
// one that is only a part of its line.
export const toggleTextComment: Command = (view) => {
  const { state } = view;
  const { main } = state.selection;
  if (findCodeBlock({ state, range: main })) return toggleComment(view);
  const comment = findCommentAround({ state, range: main });
  if (comment) {
    const { open, close } = getCommentMarks({ state, comment });
    view.dispatch({ changes: [open, close], userEvent: "input" });
    return true;
  }
  if (!main.empty) return toggleBlockComment(view);
  return state.doc.lineAt(main.head).text.trim()
    ? toggleComment(view)
    : insertSnippet("<!-- #{} -->")(view);
};
