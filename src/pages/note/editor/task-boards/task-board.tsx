import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { pointerIntersection } from "@dnd-kit/collision";
import { Accessibility } from "@dnd-kit/dom";
import {
  DragDropProvider,
  type DragMoveEvent,
  DragOverlay,
  PointerSensor,
  useDroppable,
} from "@dnd-kit/react";
import type { Extension } from "@uiw/react-codemirror";
import { cn } from "cn";
import { ChevronDownIcon, ChevronRightIcon, PlusIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { ITEM_COLORS } from "~/components/notes/item-icon";
import { Button } from "~/components/ui/button";
import { isKey } from "~/lib/keyboard";

import type { TaskState } from "../markdown/tasks";
import {
  type BoardSide,
  CARD_SELECTOR,
  focusColumn,
  focusTask,
  focusTaskAt,
  getMarkOffset,
  listCards,
  walkCards,
} from "./board-focus";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TaskCard, TaskCardContent, type TaskMove } from "./task-card";
import { TASK_COLUMNS, TASK_STATES } from "./task-columns";
import { getTaskDrop, listOtherTasks, type TaskDrop } from "./task-drop";
import {
  isInTaskEditor,
  type TaskEditing,
  type TaskPoint,
  TaskTextEditor,
} from "./task-text-editor";
import { TaskViewToggle } from "./task-view-toggle";

// The pointer only, as in the notes tree: with keys, a task moves from its menu or with Alt and the arrows.
const SENSORS = [
  PointerSensor.configure({
    preventActivation: ({ target }) =>
      target instanceof Element &&
      (target.closest("button, input") !== null || isInTaskEditor(target)),
  }),
];
const withoutAccessibility = <Plugin,>(plugins: Plugin[]) =>
  plugins.filter((plugin) => plugin !== Accessibility);

// dnd-kit types what is dragged, and what it is over, as `any`.
const getDraggedTask = ({
  source,
}: {
  source: { data: { task?: BoardTask } } | null;
}) => source?.data.task;
const getTargetState = ({
  target,
}: {
  target: { data: { state?: TaskState } } | null;
}) => target?.data.state;

type DescribedTask = Pick<TaskItem, "markOffset" | "text" | "state">;

// All of the tasks but the text of the one that is edited. When something else changes too, as with an undo, it may be another one.
const describeOthers = ({
  tasks,
  isEdited,
}: {
  tasks: readonly (DescribedTask & { subtasks: readonly DescribedTask[] })[];
  isEdited: (task: DescribedTask) => boolean;
}) => {
  const items: DescribedTask[] = tasks.flatMap((task) => [
    task,
    ...task.subtasks,
  ]);
  return JSON.stringify(
    items.map((item) => [item.state, isEdited(item) ? null : item.text]),
  );
};

const isTaskAt =
  (markOffset: TaskItem["markOffset"]) =>
  (task: Pick<TaskItem, "markOffset">) =>
    task.markOffset === markOffset;

type CardProps = React.ComponentProps<typeof TaskCard>;

type EditedTask = {
  markOffset: TaskItem["markOffset"];
  others: string;
  clickedAt: TaskPoint | null;
  // The column it was just added to, or the task it is nested in. It goes away again when nothing is typed.
  addedTo: { state: TaskState } | Pick<BoardTask, "markOffset"> | null;
};

const findDrop = ({
  operation,
  tasks,
  foldedIds,
}: Pick<DragMoveEvent, "operation"> & {
  tasks: readonly BoardTask[];
  foldedIds: ReadonlySet<string>;
}) => {
  const task = getDraggedTask(operation);
  const state = getTargetState(operation);
  if (!task || !state) return null;
  // Without its cards to be between.
  if (foldedIds.has(state)) return getTaskDrop({ tasks, task, state });
  const pointerY = operation.position.current.y;
  const cardsAbove = listCards(operation.target?.element).filter((card) => {
    const { top, height } = card.getBoundingClientRect();
    return card.dataset.task !== task.id && top + height / 2 < pointerY;
  });
  return getTaskDrop({ tasks, task, state, index: cardsAbove.length });
};

export function TaskBoard({
  title,
  tasks,
  hasOtherText,
  isSelected,
  isReadOnly,
  editorExtensions,
  readText,
  onResize,
  onKey,
  onLeave,
  onShowText,
  onTextChange,
  onMoveTask,
  onAddTask,
  onAddSubtask,
  onDeleteTask,
  foldedIds,
  onFold,
  onShowHiddenText,
}: {
  title: string | null;
  tasks: readonly BoardTask[];
  hasOtherText: boolean;
  isSelected: boolean;
  isReadOnly: boolean;
  editorExtensions: Extension;
  // The text of a task in the note as it is now.
  readText: (markOffset: TaskItem["markOffset"]) => string;
  onResize: () => void;
  // Says if it was a shortcut.
  onKey: (event: KeyboardEvent) => boolean;
  // Back to where the cursor is, or to the text on that side.
  onLeave: (side: BoardSide | null) => void;
  onShowText: () => void;
  onMoveTask: (
    move: Omit<TaskMove, "index" | "task"> & { task: TaskItem },
  ) => void;
  onTextChange: (change: {
    markOffset: TaskItem["markOffset"];
    text: string;
    userEvent: string;
  }) => void;
  // Below all the others, without text. Gives where it is.
  onAddTask: (state: TaskState) => TaskItem["markOffset"] | null;
  onAddSubtask: (
    markOffset: BoardTask["markOffset"],
  ) => TaskItem["markOffset"] | null;
  // Gives where the others are after it.
  onDeleteTask: (
    markOffset: TaskItem["markOffset"],
  ) => (markOffset: TaskItem["markOffset"]) => number;
  // `foldedIds` can have the column of the done tasks too, by its state.
} & Pick<CardProps, "foldedIds" | "onFold" | "onShowHiddenText">) {
  const { t } = useTranslation();
  const boardRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const [drop, setDrop] = useState<{ task: BoardTask; drop: TaskDrop } | null>(
    null,
  );

  // A card loses the focus when it moves: it is a new element in another column, and taken out for a moment in the same one.
  const taskToFocusRef = useRef<
    | Pick<BoardTask, "id">
    | Pick<TaskItem, "markOffset">
    | { state: TaskState; index: number | null }
    | null
  >(null);
  const [edited, setEdited] = useState<EditedTask | null>(null);
  if (
    edited &&
    describeOthers({ tasks, isEdited: isTaskAt(edited.markOffset) }) !==
      edited.others
  )
    setEdited(null);

  const leaveBoard = useEffectEvent(() => onLeave(null));
  useEffect(() => {
    const task = taskToFocusRef.current;
    if (!task) return;
    taskToFocusRef.current = null;
    const board = boardRef.current;
    // Not when it went back to the text since.
    if (document.activeElement?.matches(".cm-content")) return;
    const focusTarget = () => {
      if ("id" in task) {
        if (focusTask({ board, ...task })) return true;
        // It can be in a column that is folded.
        const hidden = tasks.find(({ id }) => id === task.id);
        return hidden
          ? focusColumn({ board, state: hidden.state, index: null })
          : false;
      }
      if ("state" in task) return focusColumn({ board, ...task });
      return focusTaskAt({ board, ...task });
    };
    const isFocused = focusTarget();
    if (!isFocused) leaveBoard();
  }, [tasks, edited]);

  // An added task without text is deleted when its editor closes. Gives the tasks that are left, as they were, and where they are now.
  const discardEmptyTask = () => {
    if (!edited?.addedTo || readText(edited.markOffset).trim())
      return {
        isDiscarded: false,
        tasks,
        getOffset: (offset: number) => offset,
      };
    const getOffset = onDeleteTask(edited.markOffset);
    const isDiscarded = isTaskAt(edited.markOffset);
    const isLeft = (task: TaskItem) => !isDiscarded(task);
    return {
      isDiscarded: true,
      tasks: tasks
        .filter(isLeft)
        .map((task) => ({ ...task, subtasks: task.subtasks.filter(isLeft) })),
      getOffset,
    };
  };

  const stopEditing = (focused: Element | null) => {
    if (!edited) return;
    const { isDiscarded, getOffset } = discardEmptyTask();
    setEdited(null);
    // It can be in another board, or in the text.
    if (focused && !boardRef.current?.contains(focused)) return;
    const { addedTo } = edited;
    if (!focused && isDiscarded && addedTo) {
      taskToFocusRef.current =
        "state" in addedTo ? { ...addedTo, index: null } : addedTo;
      return;
    }
    // The card that was edited is a new element after it.
    const markOffset = focused ? getMarkOffset(focused) : edited.markOffset;
    if (markOffset !== null)
      taskToFocusRef.current = { markOffset: getOffset(markOffset) };
  };

  const addTask = (state: TaskState) => {
    const others = discardEmptyTask().tasks;
    const markOffset = onAddTask(state);
    if (markOffset === null) return;
    const added = { markOffset, state, text: "", subtasks: [] };
    setEdited({
      markOffset,
      others: describeOthers({
        tasks: [...others, added],
        isEdited: (task) => task === added,
      }),
      clickedAt: null,
      addedTo: { state },
    });
  };

  const addSubtask = (parent: BoardTask) => {
    onFold({ id: parent.id, isFolded: false });
    const markOffset = onAddSubtask(parent.markOffset);
    if (markOffset === null) return;
    const added = { markOffset, state: "open", text: "" } as const;
    setEdited({
      markOffset,
      others: describeOthers({
        tasks: tasks.map((task) =>
          task === parent
            ? { ...task, subtasks: [...task.subtasks, added] }
            : task,
        ),
        isEdited: (task) => task === added,
      }),
      clickedAt: null,
      addedTo: { markOffset: parent.markOffset },
    });
  };

  // Goes on with the next one after an added task.
  const finishEditing = () => {
    if (!edited) return;
    const { addedTo, markOffset } = edited;
    if (!addedTo || !readText(markOffset).trim()) {
      stopEditing(null);
      return;
    }
    if ("state" in addedTo) {
      addTask(addedTo.state);
      return;
    }
    const parent = tasks.find(isTaskAt(addedTo.markOffset));
    if (parent) addSubtask(parent);
  };

  const deleteTask = (markOffset: TaskItem["markOffset"]) => {
    const isDeleted = isTaskAt(markOffset);
    const card = tasks.find(
      (task) => isDeleted(task) || task.subtasks.some(isDeleted),
    );
    if (!card) return;
    const { id, state, subtasks } = card;
    const column = tasks.filter((task) => task.state === state);
    taskToFocusRef.current = isDeleted(card)
      ? { state, index: column.indexOf(card) }
      : { id };
    onDeleteTask(markOffset);
    const { text } = subtasks.find(isDeleted) ?? card;
    setAnnouncement(t("tasksDeleted", { task: text }));
  };

  const editing: TaskEditing | null = edited && {
    markOffset: edited.markOffset,
    editor: (
      <TaskTextEditor
        key={edited.markOffset}
        label={t("tasksEditText")}
        extensions={editorExtensions}
        clickedAt={edited.clickedAt}
        readText={() => readText(edited.markOffset)}
        onChange={(change) =>
          onTextChange({ markOffset: edited.markOffset, ...change })
        }
        onEnter={finishEditing}
        onLeave={stopEditing}
      />
    ),
  };

  // CodeMirror has to know where the text below the board is.
  const reportResize = useEffectEvent(onResize);
  useEffect(() => {
    if (!boardRef.current) return;
    const observer = new ResizeObserver(() => reportResize());
    observer.observe(boardRef.current);
    return () => observer.disconnect();
  }, []);

  const moveTask = ({ task, state, beside, index }: TaskMove) => {
    onMoveTask({ task, state, beside });
    setAnnouncement(
      t("tasksMoved", {
        task: task.text,
        column: t(TASK_COLUMNS[state].label),
        position: index + 1,
        total: listOtherTasks({ tasks, task, state }).length + 1,
      }),
    );
  };

  // Keeps the last one while it is the same, so the cards do not render again at each move of the pointer.
  const showDrop = ({ operation }: Pick<DragMoveEvent, "operation">) => {
    const task = getDraggedTask(operation);
    const found = findDrop({ operation, tasks, foldedIds });
    setDrop((shown) => {
      if (!task || !found) return null;
      return shown?.drop.state === found.state &&
        shown.drop.index === found.index
        ? shown
        : { task, drop: found };
    });
  };

  // The card the line is at, before the one that goes down or after the last.
  const getDropLine = (card: BoardTask): CardProps["dropLine"] => {
    if (!drop || card.state !== drop.drop.state) return null;
    const { state, index } = drop.drop;
    const others = listOtherTasks({ tasks, task: drop.task, state });
    if (others[index]?.id === card.id) return "before";
    return index === others.length && others.at(-1)?.id === card.id
      ? "after"
      : null;
  };

  const handleKeys = (event: React.KeyboardEvent<HTMLElement>) => {
    const { target, currentTarget, nativeEvent } = event;
    // React also sends the keys of an open menu here.
    if (!(target instanceof Element && currentTarget.contains(target))) return;
    if (isKey(event, "Escape") && !isInTaskEditor(target)) {
      onLeave(null);
      return;
    }
    // An undo can move the card that has the focus.
    const id = target.closest<HTMLElement>(CARD_SELECTOR)?.dataset.task;
    taskToFocusRef.current = id === undefined ? null : { id };
    if (onKey(nativeEvent)) event.preventDefault();
    else taskToFocusRef.current = null;
  };

  return (
    <div
      ref={boardRef}
      data-task-board
      role="group"
      aria-label={title ?? t("taskBoard")}
      inert={isReadOnly}
      className={cn(
        "@container grid gap-1 rounded-xl py-1 font-sans whitespace-normal",
        isSelected && "outline-2 outline-offset-2 outline-primary",
      )}
      // The text keeps the focus and its cursor.
      onMouseDown={(event) => {
        if (!isInTaskEditor(event.target)) event.preventDefault();
      }}
      // While it goes down: the tooltip of the focused button closes with Escape, and then stops it.
      onKeyDownCapture={handleKeys}
    >
      {(title || !isReadOnly) && (
        <div className="flex items-center justify-end gap-2">
          {title && (
            <p className="min-w-0 grow font-semibold wrap-anywhere">{title}</p>
          )}
          {!isReadOnly && (
            <TaskViewToggle taskView="board" onChange={onShowText} />
          )}
        </div>
      )}
      <DragDropProvider
        sensors={SENSORS}
        plugins={withoutAccessibility}
        // The text that is edited ends with it, as the task can be another one after the move.
        onDragStart={() => {
          if (edited) onLeave(null);
        }}
        onDragMove={showDrop}
        onDragOver={showDrop}
        onDragEnd={({ canceled, operation }) => {
          setDrop(null);
          const task = getDraggedTask(operation);
          const found = canceled
            ? null
            : findDrop({ operation, tasks, foldedIds });
          if (task && found) moveTask({ task, ...found });
        }}
      >
        <div className="grid grid-cols-1 gap-2 @md:grid-cols-3 @md:has-data-folded:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          {TASK_STATES.map((state) => (
            <TaskColumn
              key={state}
              state={state}
              tasks={tasks}
              getDropLine={getDropLine}
              onMove={(move) => {
                // Not after a drag, when the focus stays in the text.
                taskToFocusRef.current = { id: move.task.id };
                moveTask(move);
              }}
              onSubtaskChange={({ task, state }) =>
                onMoveTask({ task, state, beside: null })
              }
              editing={editing}
              onEdit={({ markOffset, clickedAt }) => {
                const others = discardEmptyTask();
                setEdited({
                  markOffset: others.getOffset(markOffset),
                  others: describeOthers({
                    tasks: others.tasks,
                    isEdited: isTaskAt(markOffset),
                  }),
                  clickedAt,
                  addedTo: null,
                });
              }}
              foldedIds={foldedIds}
              onFold={onFold}
              onShowHiddenText={onShowHiddenText}
              onAddSubtask={addSubtask}
              onAdd={isReadOnly ? null : addTask}
              onDelete={deleteTask}
              // It keeps the focus.
              onMenuOpen={() => {
                discardEmptyTask();
                setEdited(null);
              }}
              onLeave={onLeave}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {(source) => {
            const task = getDraggedTask({ source });
            return (
              task && (
                <div
                  inert
                  className="rounded-lg bg-popover font-sans whitespace-normal text-popover-foreground shadow-md ring-1 ring-foreground/10"
                >
                  <TaskCardContent
                    task={task}
                    isFolded={foldedIds.has(task.id)}
                  />
                </div>
              )
            );
          }}
        </DragOverlay>
      </DragDropProvider>
      {hasOtherText && (
        <p className="text-xs text-muted-foreground">{t("tasksOtherText")}</p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function TaskColumn({
  state,
  tasks,
  getDropLine,
  onAdd,
  ...cardProps
}: {
  state: TaskState;
  getDropLine: (card: BoardTask) => CardProps["dropLine"];
  onAdd: ((state: TaskState) => void) | null;
} & Omit<CardProps, "task" | "dropLine">) {
  const cards = tasks.filter((task) => task.state === state);
  const { t } = useTranslation();
  const titleId = useId();
  const { ref, isDropTarget } = useDroppable({
    id: state,
    data: { state },
    collisionDetector: pointerIntersection,
  });
  const { label, Icon, color } = TASK_COLUMNS[state];
  const isFolded = cardProps.foldedIds.has(state);

  const walk = (event: React.KeyboardEvent<HTMLElement>) => {
    const { altKey, ctrlKey, metaKey, shiftKey } = event;
    if (altKey || ctrlKey || metaKey || shiftKey) return;
    if (!walkCards({ event, onLeave: cardProps.onLeave })) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <section
      ref={ref}
      data-folded={isFolded || undefined}
      aria-labelledby={titleId}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-xl border bg-muted/50 p-2",
        isFolded && "@md:px-1",
        isDropTarget && "bg-muted ring-1 ring-ring",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 p-1 text-sm text-muted-foreground [&>svg]:size-4",
          // Beside the other columns it is as wide as its button, with its name from top to bottom.
          isFolded && "@md:p-0 @md:[writing-mode:vertical-rl]",
        )}
      >
        <Icon className={ITEM_COLORS[color].className} />
        {/* Not a heading: those are of the note. */}
        <p id={titleId} className="grow font-medium text-foreground">
          {t(label)}
        </p>
        <span className="tabular-nums [writing-mode:horizontal-tb]">
          {cards.length}
        </span>
        {state === "done" && (
          <IconActionButton
            label={t(isFolded ? "tasksShowDone" : "tasksHideDone")}
            data-show-cards={isFolded || undefined}
            variant="ghost"
            className={cn(
              "-my-1 -mr-1 size-6",
              isFolded && "@md:order-first @md:m-0",
            )}
            onClick={() => cardProps.onFold({ id: state, isFolded: !isFolded })}
            onKeyDown={walk}
          >
            {isFolded ? <ChevronRightIcon /> : <ChevronDownIcon />}
          </IconActionButton>
        )}
      </div>
      {!isFolded && cards.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {cards.map((task) => (
            <TaskCard
              // Its id has the text, which changes with each key.
              key={
                task.markOffset === cardProps.editing?.markOffset
                  ? "edited"
                  : task.id
              }
              task={task}
              tasks={tasks}
              dropLine={getDropLine(task)}
              {...cardProps}
            />
          ))}
        </ul>
      )}
      {!isFolded && onAdd && (
        <Button
          data-add-task
          aria-describedby={titleId}
          variant="ghost"
          size="sm"
          className="justify-start text-muted-foreground"
          onClick={() => onAdd(state)}
          onKeyDown={walk}
        >
          <PlusIcon />
          {t("tasksAdd")}
        </Button>
      )}
    </section>
  );
}
