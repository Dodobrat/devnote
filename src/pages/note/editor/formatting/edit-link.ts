import type { Command, EditorState, EditorView } from "@uiw/react-codemirror";

import { findLink, getLinkParts } from "../links/find-link";
import {
  findCodeBlock,
  findNodeAround,
  getChild,
  type TextRange,
} from "../syntax-tree";
import { insertSnippet, trimRange } from "./text-edits";

export function findLinkAround({
  state,
  range,
}: {
  state: EditorState;
  range: TextRange;
}) {
  const link = findNodeAround({ state, range, names: ["Link"] });
  return getChild(link, "URL") ? link : undefined;
}

const LINK_ADDRESS = "url";

// Selects the address of the link around a range, which also shows it.
export function editLinkAddress({
  view,
  range,
}: {
  view: EditorView;
  range: TextRange;
}) {
  const { state } = view;
  const link = findLinkAround({ state, range });
  const pos = range.from;
  const url = link
    ? getLinkParts(link)?.url
    : // An address alone in the text.
      (findLink({ state, pos, side: 1 }) ?? findLink({ state, pos, side: -1 }));
  if (!url) return false;
  view.dispatch({
    selection: { anchor: url.from, head: url.to },
    scrollIntoView: true,
  });
  return true;
}

// The address of the link at the cursor, or a new link.
export const editLink: Command = (view) => {
  const { state } = view;
  const { main } = state.selection;
  if (findCodeBlock({ state, range: main })) return true;
  // A selected address gets a text instead.
  if (
    (main.empty || findLinkAround({ state, range: main })) &&
    editLinkAddress({ view, range: main })
  )
    return true;
  const { from, to } = trimRange({
    state,
    range: main.empty ? (state.wordAt(main.head) ?? main) : main,
  });
  if (from === to) return insertSnippet("[#{text}](#{url})")(view);
  const urlFrom = to + "[](".length;
  view.dispatch({
    changes: [
      { from, insert: "[" },
      { from: to, insert: `](${LINK_ADDRESS})` },
    ],
    selection: { anchor: urlFrom, head: urlFrom + LINK_ADDRESS.length },
    scrollIntoView: true,
    userEvent: "input",
  });
  return true;
};
