import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { findNodeAround, type TextRange } from "../syntax-tree";

// The text of a task, up to the end of its last line. `markAt` is where the character in its brackets is.
export function getTaskTextRange({
  state,
  markAt,
}: {
  state: EditorState;
  markAt: number;
}): TextRange {
  const { doc } = state;
  const task = findNodeAround({
    state,
    range: { from: markAt, to: markAt },
    names: ["Task"],
  });
  return {
    from: markAt + " ] ".length,
    to: doc.lineAt(task?.to ?? markAt).to,
  };
}

const LINE_BREAK = /\s*\n\s*/g;

// On one line, as it is edited in a card.
export function readTaskText({
  state,
  markAt,
}: {
  state: EditorState;
  markAt: number;
}) {
  const { from, to } = getTaskTextRange({ state, markAt });
  return state.sliceDoc(from, to).replace(LINE_BREAK, " ");
}

// Only what is different, so the cursor and the undo steps stay as they are when it is typed.
export function createTextChange({
  from,
  before,
  after,
}: {
  from: number;
  before: string;
  after: string;
}) {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let end = 0;
  while (
    end < shorter - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end++;
  return {
    from: from + start,
    to: from + before.length - end,
    insert: after.slice(start, after.length - end),
  } satisfies ChangeSpec;
}
