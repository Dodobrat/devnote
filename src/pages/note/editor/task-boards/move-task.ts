import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { TASK_MARKS, type TaskState } from "../markdown/tasks";
import { getChildren } from "../syntax-tree";
import { findListItem, fitInPlace, readListItem } from "./list-items";

// Changes the mark of a task, and puts its lines next to those of another one of the same list. The numbers and the empty lines of the list
// stay where they are: only the items change places.
export function createTaskMove({
  state,
  markAt,
  taskState,
  beside,
}: {
  state: EditorState;
  // Where the character in its brackets is.
  markAt: number;
  taskState: TaskState;
  beside: { markAt: number; placement: "before" | "after" } | null;
}): ChangeSpec {
  const newMark = {
    from: markAt,
    to: markAt + 1,
    insert: TASK_MARKS[taskState],
  };
  const node = findListItem(state, markAt);
  const besideNode = beside && findListItem(state, beside.markAt);
  if (!node?.parent || !besideNode) return newMark;

  const items = getChildren(node.parent, "ListItem").map((item) =>
    readListItem(state, item),
  );
  const oldIndex = items.findIndex(({ from }) => from === node.from);
  const besideIndex = items.findIndex(({ from }) => from === besideNode.from);
  const moved = items[oldIndex];
  if (!moved || besideIndex < 0) return newMark;

  const order = items.filter((item) => item !== moved);
  order.splice(
    besideIndex -
      (oldIndex < besideIndex ? 1 : 0) +
      (beside.placement === "after" ? 1 : 0),
    0,
    moved,
  );

  return items.flatMap((place, index) => {
    const item = order[index];
    if (!item || (item === place && item !== moved)) return [];
    const text =
      item === moved
        ? state.sliceDoc(item.from, markAt) +
          TASK_MARKS[taskState] +
          state.sliceDoc(markAt + 1, item.to)
        : state.sliceDoc(item.from, item.to);
    return {
      from: place.from,
      to: place.to,
      insert: fitInPlace({ text, item, place }),
    };
  });
}
