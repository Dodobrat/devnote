import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { TASK_MARKS, type TaskState } from "../markdown/tasks";
import { getChild, getChildren, type SyntaxNode } from "../syntax-tree";
import type { TaskList } from "./find-task-lists";
import { findListItem, readListItem } from "./list-items";

// The list a board without tasks becomes as text.
export const EMPTY_TASK = `- [${TASK_MARKS.open}] `;

type TaskAddition = { changes: ChangeSpec; markAt: number };

// The start of a line up to a position, as spaces.
const readIndent = ({ doc }: EditorState, pos: number) =>
  doc.sliceString(doc.lineAt(pos).from, pos).replace(/\S/g, " ");

const addBelow = ({
  state,
  item,
  taskState,
}: {
  state: EditorState;
  item: SyntaxNode;
  taskState: TaskState;
}): TaskAddition => {
  const { to, mark } = readListItem(state, item);
  const nextMark = mark.replace(/\d+/, (number) => String(Number(number) + 1));
  const start = `\n${readIndent(state, item.from)}${nextMark} [`;
  return {
    changes: { from: to, insert: `${start}${TASK_MARKS[taskState]}] ` },
    markAt: to + start.length,
  };
};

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
}): TaskAddition {
  const lastNode = node && getChildren(node, "ListItem").at(-1);
  if (lastNode) return addBelow({ state, item: lastNode, taskState });
  const start = "- [";
  return {
    changes: {
      from: list.from,
      insert: `${start}${TASK_MARKS[taskState]}] \n`,
    },
    markAt: list.from + start.length,
  };
}

// A task without text after those nested in another one.
export function createSubtaskAddition({
  state,
  markAt,
}: {
  state: EditorState;
  // Of the other one.
  markAt: number;
}): TaskAddition | null {
  const item = findListItem(state, markAt);
  const task = getChild(item, "Task");
  if (!item || !task) return null;
  const lastNested = [
    ...getChildren(item, "BulletList"),
    ...getChildren(item, "OrderedList"),
  ]
    .sort((one, other) => one.from - other.from)
    .flatMap((list) => getChildren(list, "ListItem"))
    .at(-1);
  if (lastNested)
    return addBelow({ state, item: lastNested, taskState: "open" });
  const { to } = readListItem(state, item);
  const start = `\n${readIndent(state, task.from)}- [`;
  return {
    changes: { from: to, insert: `${start}${TASK_MARKS.open}] ` },
    markAt: to + start.length,
  };
}
