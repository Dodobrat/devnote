import { flushSync } from "react-dom";
import { redo, undo } from "@codemirror/commands";
import { syntaxTree } from "@codemirror/language";
import { runScopeHandlers } from "@codemirror/view";
import {
  type Command,
  Decoration,
  type DecorationSet,
  type EditorSelection,
  EditorState,
  EditorView,
  type Extension,
  Prec,
  type StateCommand,
  StateField,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";

import { createKeymap } from "../create-keymap";
import { ReactWidget, type WidgetProps } from "../react-widget";
import {
  BOARD_SELECTOR,
  type BoardSide,
  CARD_SELECTOR,
  focusBoardFrom,
  focusTask,
} from "./board-focus";
import {
  BOARD_END,
  BOARD_START,
  type BoardTask,
  hasOtherText,
  listBoardTasks,
  listTaskLists,
  type TaskItem,
  type TaskList,
} from "./find-task-lists";
import { createTaskMove } from "./move-task";
import { TaskBoard } from "./task-board";
import {
  createTextChange,
  getTaskTextRange,
  readTaskText,
} from "./task-text-changes";
import { taskEditorFacet } from "./task-text-editor";
import { type TaskView, TaskViewToggle } from "./task-view-toggle";

// Draws a list of tasks as a board, when it has the marks of one around it. The text stays a list: a move on the board changes the
// character in the brackets of a task and where its lines are in the list, and nothing else.

const setTaskView = ({
  view,
  pos,
  taskView,
}: {
  view: EditorView;
  // Where the list is, or its board.
  pos: number;
  taskView: TaskView;
}) => {
  const { state } = view;
  const taskList = listTaskLists(state).find(
    ({ from, to }) => from <= pos && pos <= to,
  );
  if (!taskList) return;
  const { from, to, marked, list, hasBoard } = taskList;
  if (taskView === "text") {
    if (!hasBoard) return;
    view.dispatch({
      changes: [
        { from: marked.from, to: list.from },
        { from: list.to, to },
      ],
      userEvent: "input",
    });
    return;
  }

  const changes = state.changes(
    hasBoard
      ? []
      : [
          { from: marked.from, insert: `${BOARD_START}\n` },
          {
            from: to,
            // With a line below it to go on writing.
            insert: `\n${BOARD_END}${to === state.doc.length ? "\n" : ""}`,
          },
        ],
  );
  const { anchor, head } = state.selection.main;
  const isInList = [anchor, head].some((end) => from <= end && end <= to);
  view.dispatch({
    changes,
    // To the line below: with the cursor in the list, the board shows its text.
    selection: isInList
      ? { anchor: Math.min(changes.mapPos(to, 1) + 1, changes.newLength) }
      : undefined,
    userEvent: "input",
  });
};

const findBoard = (view: EditorView, from: number) =>
  Array.from(view.contentDOM.querySelectorAll(BOARD_SELECTOR)).find(
    (board) => view.posAtDOM(board) === from,
  );

// Shows a list as a board, with the focus on the card of the task the cursor was in.
const showBoardWithFocus = ({
  view,
  taskList: { from, list },
}: {
  view: EditorView;
  taskList: TaskList;
}) => {
  const { doc, selection } = view.state;
  const cursorOffset = doc.lineAt(selection.main.head).to - list.from;
  // The cards are rendered by React, and have to be there for the focus.
  flushSync(() => setTaskView({ view, pos: from, taskView: "board" }));

  const { state } = view;
  const taskList = listTaskLists(state).find((other) => other.from === from);
  if (!taskList) return;
  const tasks = listBoardTasks({ state, taskList });
  const task =
    tasks.findLast(
      ({ markOffset }) =>
        from + markOffset <= taskList.list.from + cursorOffset,
    ) ?? tasks[0];
  if (task) focusTask({ board: findBoard(view, from), id: task.id });
};

// The list of the cursor, or the one right above or below it: the cursor is never in a board that is drawn.
const switchTaskView: Command = (view) => {
  const { head } = view.state.selection.main;
  const taskLists = listTaskLists(view.state);
  const taskList =
    taskLists.find(({ from, to }) => from <= head && head <= to) ??
    taskLists.find(({ from, to }) => from - 1 <= head && head <= to + 1);
  if (!taskList) return false;
  const { from, to, hasBoard } = taskList;
  const isTextShown = !hasBoard || (from < head && head < to);
  if (isTextShown) showBoardWithFocus({ view, taskList });
  else setTaskView({ view, pos: from, taskView: "text" });
  return true;
};

const findFocusedBoard = (view: EditorView) => {
  const board = document.activeElement?.closest(BOARD_SELECTOR);
  const pos = board && view.posAtDOM(board);
  return listTaskLists(view.state).find(({ from }) => from === pos);
};

// An undo scrolls to the cursor, which can be far from the board that has the focus.
const runInPlace =
  (command: StateCommand): Command =>
  (view) => {
    const { state } = view;
    const board = findFocusedBoard(view);
    const scroll = view.scrollSnapshot();
    return command({
      state,
      dispatch(transaction) {
        const { changes } = transaction;
        const isInBoard =
          board && changes.touchesRange(board.from, board.to) !== false;
        // In one update: scrolled away in between, the board would be drawn again without its focus.
        view.dispatch(
          isInBoard
            ? [
                transaction,
                transaction.state.update({
                  effects: scroll.map(changes) ?? [],
                }),
              ]
            : [transaction],
        );
      },
    });
  };

// From the board that has the focus, with the cursor in the task of the focused card.
const switchToText: Command = (view) => {
  const { state } = view;
  const id =
    document.activeElement?.closest<HTMLElement>(CARD_SELECTOR)?.dataset.task;
  const taskList = findFocusedBoard(view);
  if (!taskList) return false;
  const task = listBoardTasks({ state, taskList }).find(
    (other) => other.id === id,
  );
  if (task)
    view.dispatch({
      selection: {
        anchor: state.doc.lineAt(taskList.from + task.markOffset).to,
      },
      scrollIntoView: true,
    });
  setTaskView({ view, pos: taskList.from, taskView: "text" });
  view.focus();
  return true;
};

const moveBesideBoard = ({
  view,
  from,
  side,
}: {
  view: EditorView;
  // Of the board.
  from: number;
  side: BoardSide;
}) => {
  const { doc } = view.state;
  const board = listTaskLists(view.state).find((other) => other.from === from);
  if (!board) return;
  view.dispatch({
    selection: {
      anchor:
        side === "above"
          ? Math.max(board.from - 1, 0)
          : Math.min(board.to + 1, doc.length),
    },
    scrollIntoView: true,
  });
};

class TaskViewWidget extends ReactWidget {
  eq() {
    return true;
  }

  render({ view, dom }: WidgetProps) {
    return (
      <span className="cm-task-view">
        <TaskViewToggle
          taskView="text"
          onChange={(taskView) => {
            const pos = view.posAtDOM(dom);
            const taskList = listTaskLists(view.state).find(
              ({ list }) => list.from === pos,
            );
            // Not after a click, which leaves it in the text.
            const hadFocus = dom.contains(document.activeElement);
            if (hadFocus && taskList) showBoardWithFocus({ view, taskList });
            else setTaskView({ view, pos, taskView });
          }}
        />
      </span>
    );
  }
}

class TaskBoardWidget extends ReactWidget {
  readonly tagName = "div";
  readonly title: string | null;
  readonly tasks: readonly BoardTask[];
  readonly hasOtherText: boolean;
  readonly isSelected: boolean;

  constructor({
    title,
    tasks,
    hasOtherText,
    isSelected,
  }: Pick<TaskBoardWidget, "title" | "tasks" | "hasOtherText" | "isSelected">) {
    super();
    this.title = title;
    this.tasks = tasks;
    this.hasOtherText = hasOtherText;
    this.isSelected = isSelected;
  }

  eq(other: TaskBoardWidget) {
    return (
      this.title === other.title &&
      this.hasOtherText === other.hasOtherText &&
      this.isSelected === other.isSelected &&
      JSON.stringify(this.tasks) === JSON.stringify(other.tasks)
    );
  }

  render({ view, dom }: WidgetProps) {
    const getMarkPosition = ({ markOffset }: Pick<TaskItem, "markOffset">) =>
      view.posAtDOM(dom) + markOffset;

    return (
      <TaskBoard
        title={this.title}
        tasks={this.tasks}
        hasOtherText={this.hasOtherText}
        isSelected={this.isSelected}
        // In a preview a change would not be saved.
        isReadOnly={!view.state.facet(EditorView.editable)}
        editorExtensions={view.state.facet(taskEditorFacet)}
        readText={(markOffset) =>
          readTaskText({
            state: view.state,
            markAt: getMarkPosition({ markOffset }),
          })
        }
        onResize={() => view.requestMeasure()}
        onKey={(event) => {
          const isShortcut = runScopeHandlers(view, event, BOARD_KEYS);
          // An undo can bring the text back.
          if (isShortcut && !dom.isConnected) view.focus();
          return isShortcut;
        }}
        onLeave={(side) => {
          if (side) moveBesideBoard({ view, from: view.posAtDOM(dom), side });
          view.focus();
        }}
        onShowText={() => {
          const hadFocus = dom.contains(document.activeElement);
          setTaskView({ view, pos: view.posAtDOM(dom), taskView: "text" });
          if (hadFocus) view.focus();
        }}
        onTextChange={({ markOffset, text, userEvent }) => {
          const { state } = view;
          const markAt = getMarkPosition({ markOffset });
          const { from, to } = getTaskTextRange({ state, markAt });
          view.dispatch({
            changes: createTextChange({
              from,
              before: state.sliceDoc(from, to),
              after: text,
            }),
            userEvent,
          });
        }}
        onMoveTask={({ task, state, beside }) =>
          view.dispatch({
            changes: createTaskMove({
              state: view.state,
              markAt: getMarkPosition(task),
              taskState: state,
              beside: beside && {
                markAt: getMarkPosition(beside.task),
                placement: beside.placement,
              },
            }),
            userEvent: "input",
          })
        }
      />
    );
  }
}

type TaskBoards = {
  boards: readonly TaskList[];
  decorations: DecorationSet;
  // Only the boards, which the cursor goes over as one character.
  atomicRanges: DecorationSet;
  selection: EditorSelection;
};

const createTaskBoards = (state: EditorState): TaskBoards => {
  const isEditable = state.facet(EditorView.editable);
  const taskLists = listTaskLists(state);
  // As with the address of a link: a selection that ends in the text shows it, so nothing hidden is typed over. That is where a match of
  // the search is.
  const isTextShown = ({ from, to, hasBoard }: TaskList) =>
    !hasBoard ||
    (isEditable &&
      state.selection.ranges.some(({ anchor, head }) =>
        [anchor, head].some((end) => from < end && end < to),
      ));

  const boards = taskLists
    .filter((taskList) => !isTextShown(taskList))
    .map((taskList) =>
      Decoration.replace({
        block: true,
        widget: new TaskBoardWidget({
          title: taskList.title,
          tasks: listBoardTasks({ state, taskList }),
          hasOtherText: hasOtherText({ state, taskList }),
          isSelected:
            isEditable &&
            state.selection.ranges.some(
              ({ from, to }) => from <= taskList.from && taskList.to <= to,
            ),
        }),
      }).range(taskList.from, taskList.to),
    );
  const toggles = isEditable
    ? taskLists
        .filter(isTextShown)
        .map(({ list }) =>
          Decoration.widget({ widget: new TaskViewWidget(), side: -1 }).range(
            list.from,
          ),
        )
    : [];
  return {
    boards: taskLists.filter(({ hasBoard }) => hasBoard),
    decorations: Decoration.set([...boards, ...toggles], true),
    atomicRanges: Decoration.set(boards),
    selection: state.selection,
  };
};

// A field and not a view plugin, which cannot replace whole lines.
const taskBoardsField = StateField.define<TaskBoards>({
  create: createTaskBoards,
  update(value, transaction) {
    const { state, startState, docChanged } = transaction;
    // While a mouse button is down the text does not move, or a click would select some of it. `markdownPreview` sends an empty
    // transaction when it is up.
    if (transaction.isUserEvent("select.pointer")) return value;
    if (
      !docChanged &&
      state.selection.eq(value.selection) &&
      syntaxTree(state) === syntaxTree(startState)
    )
      return value;
    return createTaskBoards(state);
  },
  provide: (field) => [
    EditorView.decorations.from(field, ({ decorations }) => decorations),
    EditorView.atomicRanges.of((view) => view.state.field(field).atomicRanges),
  ],
});

// The marks of a board are lines of their own, or it would be no board. What is typed or pasted beside one goes on the next line, and
// deleting the line break beside one does nothing.
const keepMarksOnOwnLines = EditorState.transactionFilter.of((transaction) => {
  if (!transaction.docChanged) return transaction;
  const { changes, newDoc, startState } = transaction;
  const lineBreaks: { from: number; insert: string }[] = [];
  for (const { from, to, list } of startState.field(taskBoardsField).boards) {
    // The title with the first mark.
    const startText = startState.sliceDoc(from, list.from);
    const start = changes.mapPos(from, 1);
    const end = changes.mapPos(to, -1);
    if (
      newDoc.sliceString(start, start + startText.length) !== startText ||
      newDoc.sliceString(end - BOARD_END.length, end) !== BOARD_END
    ) {
      // A line beside the board would be moved into it.
      if (transaction.isUserEvent("move.line")) return [];
      continue;
    }
    if (newDoc.lineAt(start).from !== start)
      lineBreaks.push({ from: start, insert: "\n" });
    // At the end of the note there is always a line below it, to go on writing.
    if (newDoc.lineAt(end).to !== end || end === newDoc.length)
      lineBreaks.push({ from: end, insert: "\n" });
  }
  return lineBreaks.length > 0
    ? [transaction, { changes: lineBreaks, sequential: true }]
    : transaction;
});

// With the cursor right beside a board there is no line in the page for a browser to type in: the text would be lost, or land elsewhere.
const TYPED_TEXT: string = "insertText";
const typeBesideBoard = EditorView.domEventHandlers({
  beforeinput({ inputType, data }, view) {
    const { main } = view.state.selection;
    if (inputType !== TYPED_TEXT || !data || !main.empty) return false;
    const isBesideBoard = view.state
      .field(taskBoardsField)
      .boards.some(({ from, to }) => main.head === from || main.head === to);
    if (!isBesideBoard) return false;
    view.dispatch(view.state.replaceSelection(data), {
      userEvent: "input.type",
      scrollIntoView: true,
    });
    return true;
  },
});

// The keys of a board that has the focus: CodeMirror leaves them out, as they are not pressed in the text.
const BOARD_KEYS = "task-board";
const boardKeyBindings = createKeymap([
  { key: EDITOR_KEYS.taskView, run: switchToText, scope: BOARD_KEYS },
  { key: "Mod-z", run: runInPlace(undo), scope: BOARD_KEYS },
  { key: "Mod-Shift-z", run: runInPlace(redo), scope: BOARD_KEYS },
  { key: "Mod-y", run: runInPlace(redo), scope: BOARD_KEYS },
]);

// The arrows go from the text into a board, where they go from card to card and out again on the other side.
const enterBoard =
  (side: BoardSide): Command =>
  (view) => {
    const { main, ranges } = view.state.selection;
    if (!main.empty || ranges.length > 1) return false;
    const { head } = main;
    const isAbove = side === "above";
    const next = view.moveVertically(main, isAbove).head;
    const board = view.state
      .field(taskBoardsField)
      .boards.find(({ from, to }) =>
        isAbove
          ? head === from || (head < from && from <= next)
          : head === to || (to < head && next <= to),
      );
    if (!board) return false;
    return focusBoardFrom({ board: findBoard(view, board.from), side });
  };

// Before a board is deleted it is selected, as it can be a lot of text.
const selectBoardBeside =
  (side: "before" | "after"): Command =>
  (view) => {
    const { main, ranges } = view.state.selection;
    if (!main.empty || ranges.length > 1) return false;
    const board = view.state
      .field(taskBoardsField)
      .boards.find(
        ({ from, to }) => (side === "before" ? to : from) === main.head,
      );
    if (!board) return false;
    view.dispatch({ selection: { anchor: board.from, head: board.to } });
    return true;
  };

export const taskBoards: Extension = [
  taskBoardsField,
  keepMarksOnOwnLines,
  typeBesideBoard,
  boardKeyBindings,
  // Without a list too, or the browser shows its bookmarks.
  createKeymap([
    { key: EDITOR_KEYS.taskView, run: switchTaskView, preventDefault: true },
  ]),
  // Over the keys that move the cursor, but after those of the completions.
  Prec.high(
    createKeymap([
      { key: "ArrowDown", run: enterBoard("above") },
      { key: "ArrowUp", run: enterBoard("below") },
    ]),
  ),
  Prec.highest(
    createKeymap([
      { key: "Backspace", run: selectBoardBeside("before") },
      { key: "Delete", run: selectBoardBeside("after") },
    ]),
  ),
];
