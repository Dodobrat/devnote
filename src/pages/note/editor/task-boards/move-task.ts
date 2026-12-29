import { syntaxTree } from "@codemirror/language";
import type { ChangeSpec, EditorState } from "@uiw/react-codemirror";

import { TASK_MARKS, type TaskState } from "../markdown/tasks";
import { getChild, getChildren, isNode, type SyntaxNode } from "../syntax-tree";

type ListItem = {
  // From its mark to the end of its last line, with all that is nested in it.
  from: number;
  to: number;
  // What is before its mark in the line.
  indent: number;
  // `-`, or a number.
  mark: string;
};

const findListItem = (state: EditorState, pos: number) => {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1);
  while (node && !isNode(node, "ListItem")) node = node.parent;
  return node;
};

const readListItem = (state: EditorState, node: SyntaxNode): ListItem => {
  const { doc } = state;
  const mark = getChild(node, "ListMark");
  let lastLine = doc.lineAt(node.to);
  // The space between two items belongs to neither.
  while (lastLine.from > node.from && !lastLine.text.trim())
    lastLine = doc.line(lastLine.number - 1);
  return {
    from: node.from,
    to: lastLine.to,
    indent: node.from - doc.lineAt(node.from).from,
    mark: mark ? state.sliceDoc(mark.from, mark.to) : "",
  };
};

// The text of an item in the place of another one: with its number, and with what is nested in it still below its text when that number is
// longer or shorter.
const fitInPlace = ({
  text,
  item,
  place,
}: {
  text: string;
  item: ListItem;
  place: ListItem;
}) => {
  const [firstLine = "", ...lines] = text.split("\n");
  const shift =
    place.indent + place.mark.length - (item.indent + item.mark.length);
  const extraSpaces = new RegExp(`^ {0,${Math.max(-shift, 0)}}`);
  return [
    place.mark + firstLine.slice(item.mark.length),
    ...lines.map((line) =>
      shift > 0 && line.trim()
        ? " ".repeat(shift) + line
        : line.replace(extraSpaces, ""),
    ),
  ].join("\n");
};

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
