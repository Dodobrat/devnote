import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { TASK_MARKS, type TaskState } from "../markdown/tasks";
import { getChildren } from "../syntax-tree";
import type { TaskList } from "./find-task-lists";
import { readListItem } from "./list-items";

// The list a board without tasks becomes as text.
export const EMPTY_TASK = `- [${TASK_MARKS.open}] `;

// A task without text after all the others, so it is the last one of its column too. `markAt` is where the character in its brackets
// will be.
export function createTaskAddition({
  state,
  taskList: { node, list },
  taskState,
}: {
  state: EditorState;
  taskList: TaskList;
  taskState: TaskState;
}): { changes: ChangeSpec; markAt: number } {
  const lastNode = node && getChildren(node, "ListItem").at(-1);
  if (!lastNode) {
    const start = "- [";
    return {
      changes: {
        from: list.from,
        insert: `${start}${TASK_MARKS[taskState]}] \n`,
      },
      markAt: list.from + start.length,
    };
  }
  const { to, indent, mark } = readListItem(state, lastNode);
  const nextMark = mark.replace(/\d+/, (number) => String(Number(number) + 1));
  const start = `\n${" ".repeat(indent)}${nextMark} [`;
  return {
    changes: { from: to, insert: `${start}${TASK_MARKS[taskState]}] ` },
    markAt: to + start.length,
  };
}
