import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

import { getTaskState, type TaskState } from "../markdown/tasks";
import {
  getChild,
  getChildren,
  isNode,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";
import {
  type CardText,
  readCardText,
  removeCardTextParts,
} from "./read-card-text";

// A list between these two comments is drawn as a board, and so is nothing between them. The one after it keeps what is typed below the board out of the last task.
export const BOARD_START = "<!-- task-board -->";
export const BOARD_END = "<!-- /task-board -->";

export type TaskList = {
  // Whole lines, with the title and the marks of a board.
  from: number;
  to: number;
  // Whole lines, with the marks of a board.
  marked: TextRange;
  // Whole lines, without them. Of a board without a list, where its first task goes.
  list: TextRange;
  title: string | null;
  hasBoard: boolean;
  // `null` for a board without a list.
  node: SyntaxNode | null;
};

export type TaskItem = {
  // Where the character in its brackets is, from the start of the board: a change of the text above does not change it.
  markOffset: number;
  text: string;
  cardText: CardText;
  state: TaskState;
};

// A card: a task, with those nested in it.
export type BoardTask = TaskItem & {
  // Stays the same when the task moves.
  id: string;
  // Where its list starts. It changes places only with the tasks of that.
  listOffset: number;
  // Of the item without a checkbox it is nested in.
  parentText: string | null;
  // `depth` is from 0, for those right below the task.
  subtasks: (TaskItem & { depth: number })[];
  // Where the first text below it is that its card does not show, such as a paragraph.
  hiddenTextOffset: number | null;
};

const COMMENT = /^<!--((?:(?!-->)[^])*)-->$/;

const isList = (node: SyntaxNode) =>
  isNode(node, "BulletList") || isNode(node, "OrderedList");

const isTaskList = (node: SyntaxNode) =>
  isList(node) &&
  getChildren(node, "ListItem").some((item) => getChild(item, "Task"));

// The lists with tasks at the top level of the text. One in a quote is not a whole number of lines.
export function listTaskLists(state: EditorState): TaskList[] {
  const { doc } = state;
  const isMark = (node: SyntaxNode | null, mark: string) =>
    isNode(node, "CommentBlock") &&
    node !== null &&
    doc.lineAt(node.from).text === mark;

  // The comment on the line right above, as a title is above the list also when that is text.
  const findTitle = ({ prevSibling: comment }: SyntaxNode, below: number) => {
    if (!comment || !isNode(comment, "CommentBlock")) return null;
    const { from } = doc.lineAt(comment.from);
    const { to } = doc.lineAt(comment.to);
    const text = doc.sliceString(from, to).trim();
    if (to + 1 !== below || text === BOARD_START || text === BOARD_END)
      return null;
    const title = COMMENT.exec(text)?.[1]?.trim();
    return title ? { from, title } : null;
  };

  const taskLists: TaskList[] = [];
  let node = syntaxTree(state).topNode.firstChild;
  for (; node; node = node.nextSibling) {
    const { prevSibling, nextSibling } = node;
    const isEmptyBoard =
      isMark(node, BOARD_START) && isMark(nextSibling, BOARD_END);
    const start = isEmptyBoard ? node : prevSibling;
    const hasBoard =
      isEmptyBoard ||
      (isList(node) &&
        isMark(prevSibling, BOARD_START) &&
        isMark(nextSibling, BOARD_END));
    if (!hasBoard && !isTaskList(node)) continue;
    const marked = {
      from: doc.lineAt(hasBoard && start ? start.from : node.from).from,
      to: doc.lineAt(hasBoard && nextSibling ? nextSibling.from : node.to).to,
    };
    const listFrom = doc.lineAt(node.to).to + 1;
    const list = isEmptyBoard
      ? {
          from: listFrom,
          to: Math.max(listFrom, doc.lineAt(marked.to).from - 1),
        }
      : { from: doc.lineAt(node.from).from, to: doc.lineAt(node.to).to };
    const title = findTitle(hasBoard && start ? start : node, marked.from);
    taskLists.push({
      from: title?.from ?? marked.from,
      to: marked.to,
      marked,
      list,
      title: title?.title ?? null,
      hasBoard,
      node: isEmptyBoard ? null : node,
    });
  }
  return taskLists;
}

const listChildren = (node: SyntaxNode) => {
  const children: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling)
    children.push(child);
  return children;
};

const listNestedLists = (item: SyntaxNode) => listChildren(item).filter(isList);

const findHiddenText = (task: SyntaxNode): SyntaxNode | null => {
  for (const child of listChildren(task)) {
    if (isNode(child, "ListMark") || isNode(child, "Task")) continue;
    if (!isList(child)) return child;
    for (const item of getChildren(child, "ListItem")) {
      const hidden = getChild(item, "Task") ? findHiddenText(item) : item;
      if (hidden) return hidden;
    }
  }
  return null;
};

export function listBoardTasks({
  state,
  taskList: { from, node },
}: {
  state: EditorState;
  taskList: TaskList;
}): BoardTask[] {
  // Without its line breaks and indents, which change when it moves.
  const readText = (start: number, end: number) =>
    state.sliceDoc(start, end).replace(/\s+/g, " ").trim();

  const readTask = (item: SyntaxNode): TaskItem | null => {
    const task = getChild(item, "Task");
    const marker = getChild(task, "TaskMarker");
    if (!task || !marker) return null;
    const markAt = marker.from + 1;
    return {
      markOffset: markAt - from,
      text: readText(marker.to, task.to),
      cardText: readCardText({
        state,
        range: { from: marker.to, to: task.to },
      }),
      state: getTaskState(state.sliceDoc(markAt, markAt + 1)),
    };
  };

  const listSubtasks = (
    item: SyntaxNode,
    depth: number,
  ): BoardTask["subtasks"] =>
    listNestedLists(item)
      .flatMap((list) => getChildren(list, "ListItem"))
      .flatMap((nested) => {
        const task = readTask(nested);
        return task
          ? [{ ...task, depth }, ...listSubtasks(nested, depth + 1)]
          : listSubtasks(nested, depth);
      });

  // Tasks can have the same text.
  const textCounts = new Map<string, number>();
  const createId = (text: string) => {
    const count = textCounts.get(text) ?? 0;
    textCounts.set(text, count + 1);
    return `${count}:${text}`;
  };

  const listCards = (
    list: SyntaxNode,
    parentText: string | null,
  ): BoardTask[] =>
    getChildren(list, "ListItem").flatMap((item) => {
      const task = readTask(item);
      const hiddenText = task && findHiddenText(item);
      if (task)
        return {
          ...task,
          id: createId(task.text),
          listOffset: list.from - from,
          parentText,
          subtasks: listSubtasks(item, 0),
          hiddenTextOffset: hiddenText && hiddenText.from - from,
        };
      const paragraph = getChild(item, "Paragraph");
      const text =
        paragraph &&
        removeCardTextParts(readCardText({ state, range: paragraph }));
      return listNestedLists(item).flatMap((nested) => listCards(nested, text));
    });

  return node ? listCards(node, null) : [];
}

// Whether a list has text that belongs to no card. The first paragraph of an item without a checkbox is in the cards of its tasks.
export function hasOtherText(list: SyntaxNode): boolean {
  return getChildren(list, "ListItem").some((item) => {
    if (getChild(item, "Task")) return false;
    const [, ...others] = listChildren(item).filter(
      (child) => !isNode(child, "ListMark") && !isList(child),
    );
    const nestedLists = listNestedLists(item);
    return (
      nestedLists.length === 0 ||
      others.length > 0 ||
      nestedLists.some(hasOtherText)
    );
  });
}
