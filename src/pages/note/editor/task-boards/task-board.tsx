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
import { cn } from "cn";

import { ITEM_COLORS } from "~/components/notes/item-icon";
import { isKey } from "~/lib/keyboard";

import type { TaskState } from "../markdown/tasks";
import { CARD_SELECTOR, focusTask, listCards } from "./board-focus";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TaskCard, TaskCardContent, type TaskMove } from "./task-card";
import { TASK_COLUMNS, TASK_STATES } from "./task-columns";
import { getTaskDrop, listOtherTasks, type TaskDrop } from "./task-drop";
import { TaskViewToggle } from "./task-view-toggle";

// The pointer only, as in the notes tree: with keys, a task moves from its menu or with Alt and the arrows.
const SENSORS = [
  PointerSensor.configure({
    preventActivation: ({ target }) =>
      target instanceof Element && target.closest("button, input") !== null,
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

type CardProps = React.ComponentProps<typeof TaskCard>;

const findDrop = ({
  operation,
  tasks,
}: Pick<DragMoveEvent, "operation"> & { tasks: readonly BoardTask[] }) => {
  const task = getDraggedTask(operation);
  const state = getTargetState(operation);
  if (!task || !state) return null;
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
  onResize,
  onKey,
  onLeave,
  onShowText,
  onEditTask,
  onMoveTask,
}: {
  title: string | null;
  tasks: readonly BoardTask[];
  hasOtherText: boolean;
  isSelected: boolean;
  isReadOnly: boolean;
  onResize: () => void;
  // Says if it was a shortcut.
  onKey: (event: KeyboardEvent) => boolean;
  onLeave: () => void;
  onShowText: () => void;
  onMoveTask: (
    move: Omit<TaskMove, "index" | "task"> & { task: TaskItem },
  ) => void;
  onEditTask: CardProps["onEdit"];
}) {
  const { t } = useTranslation();
  const boardRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const [drop, setDrop] = useState<{ task: BoardTask; drop: TaskDrop } | null>(
    null,
  );

  // A card loses the focus when it moves: it is a new element in another column, and taken out for a moment in the same one.
  const taskToFocusRef = useRef<BoardTask["id"] | null>(null);
  useEffect(() => {
    const id = taskToFocusRef.current;
    if (id === null) return;
    taskToFocusRef.current = null;
    // Not when it went back to the text since.
    if (
      document.activeElement?.contains(boardRef.current) &&
      document.activeElement !== document.body
    )
      return;
    focusTask({ board: boardRef.current, id });
  }, [tasks]);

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
    const found = findDrop({ operation, tasks });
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
    if (isKey(event, "Escape")) {
      onLeave();
      return;
    }
    // An undo can move the card that has the focus.
    taskToFocusRef.current =
      target.closest<HTMLElement>(CARD_SELECTOR)?.dataset.task ?? null;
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
      onMouseDown={(event) => event.preventDefault()}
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
        onDragMove={showDrop}
        onDragOver={showDrop}
        onDragEnd={({ canceled, operation }) => {
          setDrop(null);
          const task = getDraggedTask(operation);
          const found = canceled ? null : findDrop({ operation, tasks });
          if (task && found) moveTask({ task, ...found });
        }}
      >
        <div className="grid grid-cols-1 gap-2 @md:grid-cols-3">
          {TASK_STATES.map((state) => (
            <TaskColumn
              key={state}
              state={state}
              tasks={tasks}
              getDropLine={getDropLine}
              onMove={(move) => {
                // Not after a drag, when the focus stays in the text.
                taskToFocusRef.current = move.task.id;
                moveTask(move);
              }}
              onSubtaskChange={({ task, state }) =>
                onMoveTask({ task, state, beside: null })
              }
              onEdit={onEditTask}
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
                  <TaskCardContent task={task} />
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
  ...cardProps
}: {
  state: TaskState;
  getDropLine: (card: BoardTask) => CardProps["dropLine"];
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

  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-xl border bg-muted/50 p-2",
        isDropTarget && "bg-muted ring-1 ring-ring",
      )}
    >
      <div className="flex items-center gap-2 p-1 text-sm text-muted-foreground [&>svg]:size-4">
        <Icon className={ITEM_COLORS[color].className} />
        {/* Not a heading: those are of the note. */}
        <p id={titleId} className="grow font-medium text-foreground">
          {t(label)}
        </p>
        <span className="tabular-nums">{cards.length}</span>
      </div>
      {cards.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {cards.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              tasks={tasks}
              dropLine={getDropLine(task)}
              {...cardProps}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
