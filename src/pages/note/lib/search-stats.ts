import { getSearchQuery } from "@codemirror/search";
import type { EditorState } from "@uiw/react-codemirror";

// How many matches the search has, and which of them the cursor is at (from 1; the last one when it is past them all).
export function getSearchStats(state: EditorState) {
  const query = getSearchQuery(state);
  // An unfinished regular expression is not valid.
  if (!query.valid) return { current: 0, total: 0 };

  const cursorPosition = state.selection.main.from;
  let total = 0;
  let current = 0;
  const matches = query.getCursor(state);
  for (let match = matches.next(); !match.done; match = matches.next()) {
    total++;
    if (current === 0 && match.value.from >= cursorPosition) current = total;
  }
  return { current: current || total, total };
}
