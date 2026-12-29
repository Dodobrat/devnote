import { useTranslation } from "react-i18next";
import { useDraggable } from "@dnd-kit/react";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EllipsisVerticalIcon,
  PencilIcon,
} from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { ITEM_COLORS } from "~/components/notes/item-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
} from "~/components/ui/dropdown-menu";
import type { EditorKey } from "~/constants/keyboard";
import { getShortcutLabel, isKey } from "~/lib/keyboard";

import type { TaskState } from "../markdown/tasks";
import { focusClickedCard, walkCards } from "./board-focus";
import type { BoardTask } from "./find-task-lists";
import { type SubtaskChange, SubtaskList } from "./subtask-list";
import { TASK_COLUMNS, TASK_STATES } from "./task-columns";
import { getTaskDrop, getTaskStep, type TaskDrop } from "./task-drop";
import { InlineMarkdown, TaskText } from "./task-text";

export type TaskMove = { task: BoardTask } & TaskDrop;

export function TaskCard({
  task,
  tasks,
  dropLine,
  onMove,
  onSubtaskChange,
  onEdit,
}: {
  task: BoardTask;
  // All of the board.
  tasks: readonly BoardTask[];
  // On the side where what is dragged would land.
  dropLine: "before" | "after" | null;
  onMove: (move: TaskMove) => void;
  onSubtaskChange: (change: SubtaskChange) => void;
  onEdit: (task: BoardTask) => void;
}) {
  const { t } = useTranslation();
  const { ref, isDragSource } = useDraggable({ id: task.id, data: { task } });

  const move = (drop: TaskDrop | null) => {
    if (drop) onMove({ task, ...drop });
  };
  const stepUp = getTaskStep({ tasks, task, step: "up" });
  const stepDown = getTaskStep({ tasks, task, step: "down" });

  const moveToColumn = (step: -1 | 1) => {
    const state = TASK_STATES[TASK_STATES.indexOf(task.state) + step];
    if (state) move(getTaskDrop({ tasks, task, state }));
  };

  const moveOrWalk = (event: React.KeyboardEvent<HTMLElement>) => {
    const { altKey, ctrlKey, metaKey, shiftKey, target, currentTarget } = event;
    if (ctrlKey || metaKey || shiftKey) return;
    // React also sends the keys of the open menu here.
    if (!(target instanceof Node && currentTarget.contains(target))) return;
    if (!altKey) {
      if (!walkCards(event)) return;
    } else if (isKey(event, "ArrowLeft")) moveToColumn(-1);
    else if (isKey(event, "ArrowRight")) moveToColumn(1);
    else if (isKey(event, "ArrowUp")) move(stepUp);
    else if (isKey(event, "ArrowDown")) move(stepDown);
    else return;
    // An arrow opens the menu, and with Alt it is the history of the browser.
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <li
      ref={ref}
      data-task={task.id}
      className={cn(
        "relative cursor-grab rounded-lg border bg-card text-card-foreground select-none [-webkit-touch-callout:none] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50 hover:border-ring",
        isDragSource && "opacity-50",
      )}
      // While it goes down: the button of the menu takes some of these keys.
      onKeyDownCapture={moveOrWalk}
      onClick={focusClickedCard}
    >
      <TaskCardContent task={task} onSubtaskChange={onSubtaskChange} />
      <DropdownMenu>
        <IconMenuTrigger
          label={t("tasksActions", { task: task.text })}
          variant="ghost"
          className="absolute top-1 right-1 size-8 text-muted-foreground"
        >
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {TASK_STATES.filter((state) => state !== task.state).map((state) => {
            const { label, Icon, color } = TASK_COLUMNS[state];
            return (
              <DropdownMenuItem
                key={state}
                onClick={() => move(getTaskDrop({ tasks, task, state }))}
              >
                <Icon className={ITEM_COLORS[color].className} />
                {t(label)}
                <MoveShortcut
                  keys={getColumnKeys({ from: task.state, to: state })}
                />
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuItem disabled={!stepUp} onClick={() => move(stepUp)}>
            <ArrowUpIcon />
            {t("tasksMoveUp")}
            <MoveShortcut keys="Alt-ArrowUp" />
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!stepDown} onClick={() => move(stepDown)}>
            <ArrowDownIcon />
            {t("tasksMoveDown")}
            <MoveShortcut keys="Alt-ArrowDown" />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onEdit(task)}>
            <PencilIcon />
            {t("tasksEdit")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dropLine && (
        <span
          className={cn(
            "pointer-events-none absolute inset-x-0 h-0.5 bg-primary",
            // In the middle of the gap between two cards.
            dropLine === "before" ? "-top-1.5" : "-bottom-1.5",
          )}
        />
      )}
    </li>
  );
}

// Only for the column right beside the task.
const getColumnKeys = ({ from, to }: { from: TaskState; to: TaskState }) => {
  const step = TASK_STATES.indexOf(to) - TASK_STATES.indexOf(from);
  if (step === 1) return "Alt-ArrowRight";
  return step === -1 ? "Alt-ArrowLeft" : null;
};

function MoveShortcut({ keys }: { keys: EditorKey | null }) {
  return (
    keys && (
      <DropdownMenuShortcut className="tracking-normal">
        {getShortcutLabel(keys)}
      </DropdownMenuShortcut>
    )
  );
}

export function TaskCardContent({
  task: { state, text, parentText, subtasks },
  onSubtaskChange,
}: {
  task: BoardTask;
  onSubtaskChange?: (change: SubtaskChange) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 p-3 text-sm">
      <div className="grid grid-cols-1 gap-1 pr-7">
        {parentText && (
          <p className="truncate text-xs text-muted-foreground">
            <InlineMarkdown>{parentText}</InlineMarkdown>
          </p>
        )}
        <TaskText text={text} state={state} />
      </div>
      {subtasks.length > 0 && (
        <SubtaskList subtasks={subtasks} onChange={onSubtaskChange} />
      )}
    </div>
  );
}
