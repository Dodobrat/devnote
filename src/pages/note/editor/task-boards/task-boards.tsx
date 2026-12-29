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
  StateEffect,
  StateField,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";
import { listLinkedIds } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

import { createKeymap } from "../create-keymap";
import { goToFootnote } from "../footnotes/footnotes";
import { getSpaceBeforeBlock } from "../formatting/text-edits";
import { createImageElement } from "../images/image-widget";
import { noteLinksFacet } from "../links/note-links";
import type { TaskState } from "../markdown/tasks";
import { ReactWidget, type WidgetProps } from "../react-widget";
import {
  createSubtaskAddition,
  createTaskAddition,
  EMPTY_TASK,
} from "./add-task";
import {
  BOARD_SELECTOR,
  type BoardSide,
  focusBoardFrom,
  focusTask,
  getMarkOffset,
} from "./board-focus";
import { createTaskDeletion } from "./delete-task";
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
import { TaskTextContext } from "./task-text-context";
import { taskEditorFacet } from "./task-text-editor";
import { TaskViewToggle } from "./task-view-toggle";

// Draws a list of tasks as a board, when it has the marks of one around it. The text stays a list: a move on the board changes the
// character in the brackets of a task and where its lines are in the list, and nothing else.

// The list at a place in the text, or its board.
const findTaskList = (state: EditorState, pos: number) =>
  listTaskLists(state).find(({ from, to }) => from <= pos && pos <= to);

type ShownList = { view: EditorView; taskList: TaskList };

const showText = ({ view, taskList: { to, marked, list, node } }: ShownList) =>
  view.dispatch(
    node
      ? {
          changes: [
            { from: marked.from, to: list.from },
            { from: list.to, to },
          ],
          userEvent: "input",
        }
      : {
          // Without a list there would be nothing left to switch back.
          changes: { from: marked.from, to, insert: EMPTY_TASK },
          selection: { anchor: marked.from + EMPTY_TASK.length },
          userEvent: "input",
        },
  );

// How high the text of a list is that becomes a board, which takes its place.
const setTextHeight = StateEffect.define<number>();

const showBoard = ({
  view,
  taskList: { from, to, marked, hasBoard },
}: ShownList) => {
  const { state } = view;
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
    effects: setTextHeight.of(
      view.lineBlockAt(to).bottom - view.lineBlockAt(from).top,
    ),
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

// With the focus on the card of the task the cursor was in.
const showBoardWithFocus = ({ view, taskList }: ShownList) => {
  const { state } = view;
  const { from } = taskList;
  const lineEnd = state.doc.lineAt(state.selection.main.head).to;
  const tasks = listBoardTasks({ state, taskList });
  const task =
    tasks.findLast(({ markOffset }) => from + markOffset <= lineEnd) ??
    tasks[0];
  // The cards are rendered by React, and have to be there for the focus.
  flushSync(() => showBoard({ view, taskList }));
  const board = findBoard(view, from);
  if (task) focusTask({ board, id: task.id });
  else focusBoardFrom({ board, side: "above" });
};

// A board without tasks on lines of its own, with the focus on the button that adds the first one. A list with the cursor in it becomes
// a board instead.
export const insertTaskBoard = (view: EditorView) => {
  const { state } = view;
  const { to: end, head } = state.selection.main;
  const taskList = findTaskList(state, head);
  if (
    taskList &&
    (!taskList.hasBoard || (taskList.from < head && head < taskList.to))
  ) {
    showBoardWithFocus({ view, taskList });
    return;
  }
  const line = state.doc.lineAt(taskList?.to ?? end);
  const isEmpty = !line.text.trim();
  const from = isEmpty ? line.from : line.to;
  const space = getSpaceBeforeBlock(state, line);
  const insert = `${space}${BOARD_START}\n${BOARD_END}\n`;
  flushSync(() =>
    view.dispatch({
      changes: { from, to: line.to, insert },
      selection: { anchor: from + insert.length },
      scrollIntoView: true,
      userEvent: "input",
    }),
  );
  focusBoardFrom({
    board: findBoard(view, from + space.length),
    side: "above",
  });
};

// The list of the cursor, or the one right above or below it: the cursor is never in a board that is drawn.
const switchTaskView: Command = (view) => {
  const { state } = view;
  const { head } = state.selection.main;
  const taskList =
    findTaskList(state, head) ??
    findTaskList(state, head - 1) ??
    findTaskList(state, head + 1);
  if (!taskList) return false;
  const { from, to, hasBoard } = taskList;
  const isTextShown = !hasBoard || (from < head && head < to);
  if (isTextShown) showBoardWithFocus({ view, taskList });
  else showText({ view, taskList });
  return true;
};

const findFocusedBoard = (view: EditorView) => {
  const board = document.activeElement?.closest(BOARD_SELECTOR);
  return board && findTaskList(view.state, view.posAtDOM(board));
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

// From the board that has the focus, with the cursor in the task that has it there.
const switchToText: Command = (view) => {
  const taskList = findFocusedBoard(view);
  if (!taskList) return false;
  const markOffset =
    document.activeElement && getMarkOffset(document.activeElement);
  if (markOffset !== null)
    view.dispatch({
      selection: {
        anchor: view.state.doc.lineAt(taskList.from + markOffset).to,
      },
      scrollIntoView: true,
    });
  showText({ view, taskList });
  view.focus();
  return true;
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
          onChange={() => {
            const taskList = findTaskList(view.state, view.posAtDOM(dom));
            if (!taskList) return;
            // Not after a click, which leaves it in the text.
            const hadFocus = dom.contains(document.activeElement);
            if (hadFocus) showBoardWithFocus({ view, taskList });
            else showBoard({ view, taskList });
          }}
        />
      </span>
    );
  }
}

type BoardContent = Pick<
  React.ComponentProps<typeof TaskBoard>,
  "title" | "tasks" | "hasOtherText" | "isSelected"
> & { deletedNoteIds: readonly Note["id"][] };

// What a board keeps when its content changes.
type BoardMemory = {
  // As it was last measured, in pixels, or as its text was.
  height: number;
  // The cards that hide their nested tasks, and the column of the done tasks.
  foldedIds: ReadonlySet<string>;
};

const UNKNOWN_HEIGHT = -1;

// What has more than this starts folded. Later only a click folds it, for nothing to go away while it is worked on.
const MAX_UNFOLDED = 10;

const listFoldedIds = (tasks: readonly BoardTask[]) => {
  const doneTasks = tasks.filter(({ state }) => state === "done");
  return new Set<string>([
    ...tasks
      .filter(({ subtasks }) => subtasks.length > MAX_UNFOLDED)
      .map(({ id }) => id),
    ...(doneTasks.length > MAX_UNFOLDED ? ["done" satisfies TaskState] : []),
  ]);
};

class TaskBoardWidget extends ReactWidget {
  readonly tagName = "div";
  readonly content: BoardContent;
  readonly memory: BoardMemory;

  constructor({
    content,
    memory,
  }: Pick<TaskBoardWidget, "content" | "memory">) {
    super();
    this.content = content;
    this.memory = memory;
  }

  // Each change makes a new widget. Taken to be as high as a line, a tall board that is scrolled down would be out of view to CodeMirror,
  // which then removes it, with the focus and the text that is edited in it.
  get estimatedHeight() {
    return this.memory.height;
  }

  eq(other: TaskBoardWidget) {
    return JSON.stringify(this.content) === JSON.stringify(other.content);
  }

  fold({ id, isFolded }: { id: string; isFolded: boolean }) {
    const { foldedIds } = this.memory;
    this.memory.foldedIds = isFolded
      ? foldedIds.union(new Set([id]))
      : foldedIds.difference(new Set([id]));
  }

  render({ view, dom }: WidgetProps) {
    const { deletedNoteIds, ...content } = this.content;
    const getMarkPosition = ({ markOffset }: Pick<TaskItem, "markOffset">) =>
      view.posAtDOM(dom) + markOffset;

    return (
      <TaskTextContext
        value={{
          deletedNoteIds,
          openPath: (path) => view.state.facet(noteLinksFacet)?.openPath(path),
          goToFootnote: (label) => {
            goToFootnote(view, label);
            view.focus();
          },
          createImage: (image) => createImageElement({ view, ...image }),
        }}
      >
        <TaskBoard
          {...content}
          // In a preview a change would not be saved.
          isReadOnly={!view.state.facet(EditorView.editable)}
          editorExtensions={view.state.facet(taskEditorFacet)}
          readText={(markOffset) =>
            readTaskText({
              state: view.state,
              markAt: getMarkPosition({ markOffset }),
            })
          }
          onResize={() => {
            this.memory.height = dom.offsetHeight;
            view.requestMeasure();
          }}
          onKey={(event) => {
            const isShortcut = runScopeHandlers(view, event, BOARD_KEYS);
            // An undo can bring the text back.
            if (isShortcut && !dom.isConnected) view.focus();
            return isShortcut;
          }}
          onLeave={(side) => {
            const board = side && findTaskList(view.state, view.posAtDOM(dom));
            if (board)
              view.dispatch({
                selection: {
                  anchor:
                    side === "above"
                      ? Math.max(board.from - 1, 0)
                      : Math.min(board.to + 1, view.state.doc.length),
                },
                scrollIntoView: true,
              });
            view.focus();
          }}
          onShowText={() => {
            const hadFocus = dom.contains(document.activeElement);
            const taskList = findTaskList(view.state, view.posAtDOM(dom));
            if (taskList) showText({ view, taskList });
            if (hadFocus) view.focus();
          }}
          onTextChange={({ markOffset, text, userEvent }) => {
            const { state } = view;
            const markAt = getMarkPosition({ markOffset });
            const { from, to } = getTaskTextRange({ state, markAt });
            const transaction = state.update({
              changes: createTextChange({
                from,
                before: state.sliceDoc(from, to),
                after: text,
              }),
              userEvent,
            });
            const isEdited = (task: TaskItem) => task.markOffset === markOffset;
            const edited = this.content.tasks.find(isEdited);
            if (edited && this.memory.foldedIds.has(edited.id)) {
              // Its id has the text.
              const { state } = transaction;
              const taskList = findTaskList(state, view.posAtDOM(dom));
              const renamed =
                taskList && listBoardTasks({ state, taskList }).find(isEdited);
              if (renamed) this.fold({ id: renamed.id, isFolded: true });
            }
            view.dispatch(transaction);
          }}
          foldedIds={this.memory.foldedIds}
          onFold={(fold) => {
            this.fold(fold);
            this.updateDOM(dom, view);
          }}
          onShowHiddenText={(offset) => {
            // With the cursor in it, a board shows its text.
            view.dispatch({
              selection: { anchor: view.posAtDOM(dom) + offset },
              scrollIntoView: true,
            });
            view.focus();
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
          onAddTask={(taskState) => {
            const { state } = view;
            const from = view.posAtDOM(dom);
            const taskList = findTaskList(state, from);
            if (!taskList) return null;
            const { changes, markAt } = createTaskAddition({
              state,
              taskList,
              taskState,
            });
            view.dispatch({ changes, userEvent: "input" });
            return markAt - from;
          }}
          onAddSubtask={(markOffset) => {
            const addition = createSubtaskAddition({
              state: view.state,
              markAt: getMarkPosition({ markOffset }),
            });
            if (!addition) return null;
            const { changes, markAt } = addition;
            view.dispatch({ changes, userEvent: "input" });
            return markAt - view.posAtDOM(dom);
          }}
          onDeleteTask={(markOffset) => {
            const from = view.posAtDOM(dom);
            const changes = view.state.changes(
              createTaskDeletion({
                state: view.state,
                markAt: from + markOffset,
              }),
            );
            view.dispatch({ changes, userEvent: "delete" });
            return (offset) => changes.mapPos(from + offset) - from;
          }}
        />
      </TaskTextContext>
    );
  }
}

type TaskBoards = {
  boards: readonly (TaskList & { memory: BoardMemory })[];
  decorations: DecorationSet;
  // Only the boards, which the cursor goes over as one character.
  atomicRanges: DecorationSet;
  selection: EditorSelection;
};

const createTaskBoards = (
  state: EditorState,
  {
    findMemory,
    textHeight = UNKNOWN_HEIGHT,
  }: {
    // Of the board that was at a place before.
    findMemory?: (from: number) => BoardMemory | undefined;
    textHeight?: number;
  } = {},
): TaskBoards => {
  const isEditable = state.facet(EditorView.editable);
  const taskLists = listTaskLists(state).map((taskList) => {
    const tasks = taskList.hasBoard ? listBoardTasks({ state, taskList }) : [];
    return {
      ...taskList,
      tasks,
      memory: findMemory?.(taskList.from) ?? {
        height: textHeight,
        // In a preview it could not be shown again.
        foldedIds: isEditable ? listFoldedIds(tasks) : new Set<string>(),
      },
    };
  });
  // As with the address of a link: a selection that ends in the text shows it, so nothing hidden is typed over. That is where a match of
  // the search is.
  const isTextShown = ({ from, to, hasBoard }: TaskList) =>
    !hasBoard ||
    (isEditable &&
      state.selection.ranges.some(({ anchor, head }) =>
        [anchor, head].some((end) => from < end && end < to),
      ));

  const notes = state.facet(noteLinksFacet)?.notes;
  const listDeletedNoteIds = ({ from, to }: TaskList) =>
    notes
      ? listLinkedIds(state.sliceDoc(from, to)).filter(
          (linkedId) => !notes.some(({ id }) => id === linkedId),
        )
      : [];

  const boards = taskLists
    .filter((taskList) => !isTextShown(taskList))
    .map((taskList) =>
      Decoration.replace({
        block: true,
        widget: new TaskBoardWidget({
          content: {
            title: taskList.title,
            tasks: taskList.tasks,
            hasOtherText: taskList.node !== null && hasOtherText(taskList.node),
            deletedNoteIds: listDeletedNoteIds(taskList),
            isSelected:
              isEditable &&
              state.selection.ranges.some(
                ({ from, to }) => from <= taskList.from && taskList.to <= to,
              ),
          },
          memory: taskList.memory,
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
  create: (state) => createTaskBoards(state),
  update(value, transaction) {
    const { state, startState, docChanged } = transaction;
    // While a mouse button is down the text does not move, or a click would select some of it. `markdownPreview` sends an empty
    // transaction when it is up.
    if (transaction.isUserEvent("select.pointer")) return value;
    if (
      !docChanged &&
      state.selection.eq(value.selection) &&
      state.facet(noteLinksFacet) === startState.facet(noteLinksFacet) &&
      syntaxTree(state) === syntaxTree(startState)
    )
      return value;
    return createTaskBoards(state, {
      findMemory: (start) =>
        value.boards.find(
          ({ from }) => transaction.changes.mapPos(from, 1) === start,
        )?.memory,
      textHeight: transaction.effects.find((effect) => effect.is(setTextHeight))
        ?.value,
    });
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
