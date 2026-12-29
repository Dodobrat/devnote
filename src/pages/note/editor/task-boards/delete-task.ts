import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { getChildren } from "../syntax-tree";
import { findListItem, fitInPlace, readListItem } from "./list-items";

// Deletes a task with those nested in it. As with a move, the numbers and the empty lines of the list stay where they are: the items below
// each go one place up, and the last place is gone.
export function createTaskDeletion({
  state,
  markAt,
}: {
  state: EditorState;
  // Where the character in its brackets is.
  markAt: number;
}): ChangeSpec {
  const { doc } = state;
  const node = findListItem(state, markAt);
  if (!node?.parent) return [];
  const items = getChildren(node.parent, "ListItem").map((item) =>
    readListItem(state, item),
  );
  const index = items.findIndex(({ from }) => from === node.from);
  const last = items.at(-1);
  if (index < 0 || !last) return [];

  const lineStart = doc.lineAt(last.from).from;
  // A list can start on the line of the item it is in.
  const isFirstInLine = !doc.sliceString(lineStart, last.from).trim();
  const listStart = isFirstInLine ? Math.max(lineStart - 1, 0) : last.from;
  return [
    ...items.slice(index, -1).flatMap((place, offset) => {
      const item = items[index + offset + 1];
      if (!item) return [];
      const text = state.sliceDoc(item.from, item.to);
      return {
        from: place.from,
        to: place.to,
        insert: fitInPlace({ text, item, place }),
      };
    }),
    { from: items.at(-2)?.to ?? listStart, to: last.to },
  ];
}
