import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useDraggable } from "@dnd-kit/react";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EllipsisVerticalIcon,
  FileTextIcon,
  ListPlusIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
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
import {
  type BoardSide,
  focusClickedCard,
  getMarkOffset,
  walkCards,
} from "./board-focus";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { type SubtaskChange, SubtaskList } from "./subtask-list";
import { TASK_COLUMNS, TASK_STATES } from "./task-columns";
import { getTaskDrop, getTaskStep, type TaskDrop } from "./task-drop";
import { InlineMarkdown, TaskText } from "./task-text";
import {
  isInTaskEditor,
  type TaskEditing,
  type TaskPoint,
} from "./task-text-editor";

export type TaskMove = { task: BoardTask } & TaskDrop;

export function TaskCard({
  task,
  tasks,
  dropLine,
  editing,
  foldedIds,
  onFold,
  onShowHiddenText,
  onAddSubtask,
  onMove,
  onSubtaskChange,
  onEdit,
  onDelete,
  onMenuOpen,
  onLeave,
}: {
  task: BoardTask;
  // All of the board.
  tasks: readonly BoardTask[];
  // On the side where what is dragged would land.
  dropLine: "before" | "after" | null;
  onMove: (move: TaskMove) => void;
  onSubtaskChange: (change: SubtaskChange) => void;
  // Of any card of the board.
  editing: TaskEditing | null;
  // The cards that hide their nested tasks.
  foldedIds: ReadonlySet<string>;
  onFold: (fold: { id: string; isFolded: boolean }) => void;
  onShowHiddenText: (offset: number) => void;
  onAddSubtask: (task: BoardTask) => void;
  // Of the task, or of one nested in it.
  onEdit: (edit: {
    markOffset: TaskItem["markOffset"];
    clickedAt: TaskPoint | null;
  }) => void;
  // As `onEdit`.
  onDelete: (markOffset: TaskItem["markOffset"]) => void;
  onMenuOpen: () => void;
  onLeave: (side: BoardSide) => void;
}) {
  const { t } = useTranslation();
  const textId = useId();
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

  const handleKeys = (event: React.KeyboardEvent<HTMLElement>) => {
    const { altKey, ctrlKey, metaKey, shiftKey, target, currentTarget } = event;
    if (ctrlKey || metaKey || shiftKey) return;
    // React also sends the keys of the open menu here.
    if (!(target instanceof Element && currentTarget.contains(target))) return;
    if (isInTaskEditor(target)) return;
    if (!altKey) {
      const markOffset = getMarkOffset(target);
      // The browser clicks what has the focus itself.
      if (
        isKey(event, "Enter") &&
        target.closest("a, button:not([data-task-menu])")
      )
        return;
      if (isKey(event, "Enter") && markOffset !== null)
        onEdit({ markOffset, clickedAt: null });
      else if (
        (isKey(event, "Delete") || isKey(event, "Backspace")) &&
        markOffset !== null
      )
        onDelete(markOffset);
      else if (!walkCards({ event, onLeave })) return;
    } else if (isKey(event, "ArrowLeft")) moveToColumn(-1);
    else if (isKey(event, "ArrowRight")) moveToColumn(1);
    else if (isKey(event, "ArrowUp")) move(stepUp);
    else if (isKey(event, "ArrowDown")) move(stepDown);
    else if (isKey(event, "Enter"))
      target
        .closest("[data-mark-offset]")
        ?.querySelector<HTMLElement>("[data-task-text] :is(a, button)")
        ?.click();
    else return;
    // Enter and an arrow open the menu, and an arrow with Alt is the history of the browser.
    event.preventDefault();
    event.stopPropagation();
  };

  // The first click focuses the card, for the keys that move it. One on the text of a focused card edits that, so a double click does too.
  const focusOrEdit = (event: React.MouseEvent<HTMLElement>) => {
    const { target, currentTarget, clientX, clientY } = event;
    if (!(target instanceof Element && currentTarget.contains(target))) return;
    if (isInTaskEditor(target) || target.closest("a, button")) return;
    const markOffset = target.closest("[data-task-text]")
      ? getMarkOffset(target)
      : null;
    if (markOffset !== null && currentTarget.contains(document.activeElement))
      onEdit({ markOffset, clickedAt: { x: clientX, y: clientY } });
    else focusClickedCard({ card: currentTarget, target });
  };

  return (
    <li
      ref={ref}
      data-task={task.id}
      data-mark-offset={task.markOffset}
      className={cn(
        "relative cursor-grab rounded-lg border bg-card text-card-foreground select-none [-webkit-touch-callout:none] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50 hover:border-ring",
        isDragSource && "opacity-50",
      )}
      // While it goes down: the button of the menu takes some of these keys.
      onKeyDownCapture={handleKeys}
      onClick={focusOrEdit}
    >
      <TaskCardContent
        textId={textId}
        task={task}
        editing={editing}
        isFolded={foldedIds.has(task.id)}
        onFold={(isFolded) => onFold({ id: task.id, isFolded })}
        onShowHiddenText={onShowHiddenText}
        onSubtaskChange={onSubtaskChange}
      />
      <DropdownMenu
        onOpenChange={(isOpen) => {
          if (isOpen) onMenuOpen();
        }}
      >
        <IconMenuTrigger
          label={t("tasksActions")}
          aria-describedby={textId}
          data-task-menu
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
                <ItemShortcut
                  keys={getColumnKeys({ from: task.state, to: state })}
                />
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuItem disabled={!stepUp} onClick={() => move(stepUp)}>
            <ArrowUpIcon />
            {t("tasksMoveUp")}
            <ItemShortcut keys="Alt-ArrowUp" />
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!stepDown} onClick={() => move(stepDown)}>
            <ArrowDownIcon />
            {t("tasksMoveDown")}
            <ItemShortcut keys="Alt-ArrowDown" />
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              onEdit({ markOffset: task.markOffset, clickedAt: null })
            }
          >
            <PencilIcon />
            {t("tasksEdit")}
            <ItemShortcut keys="Enter" />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAddSubtask(task)}>
            <ListPlusIcon />
            {t("tasksAddNested")}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(task.markOffset)}
          >
            <Trash2Icon />
            {t("delete")}
            <ItemShortcut keys="Delete" />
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

function ItemShortcut({ keys }: { keys: EditorKey | null }) {
  return (
    keys && (
      <DropdownMenuShortcut className="tracking-normal">
        {getShortcutLabel(keys)}
      </DropdownMenuShortcut>
    )
  );
}

export function TaskCardContent({
  textId,
  task: { markOffset, state, cardText, parentText, subtasks, hiddenTextOffset },
  editing = null,
  isFolded,
  onFold,
  onShowHiddenText,
  onSubtaskChange,
}: {
  textId?: string;
  task: BoardTask;
  editing?: TaskEditing | null;
  isFolded: boolean;
  onFold?: (isFolded: boolean) => void;
  onShowHiddenText?: (offset: number) => void;
  onSubtaskChange?: (change: SubtaskChange) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-1 p-3 text-sm">
      <div className="grid grid-cols-1 gap-1 pr-7">
        {parentText && (
          <p className="truncate text-xs text-muted-foreground">
            <InlineMarkdown>{parentText}</InlineMarkdown>
          </p>
        )}
        {editing?.markOffset === markOffset ? (
          <div id={textId}>{editing.editor}</div>
        ) : (
          <TaskText id={textId} cardText={cardText} state={state} />
        )}
      </div>
      {subtasks.length > 0 && (
        <SubtaskList
          subtasks={subtasks}
          isFolded={isFolded}
          onFold={onFold}
          editing={editing}
          onChange={onSubtaskChange}
        />
      )}
      {hiddenTextOffset !== null && (
        <IconActionButton
          label={t("tasksHiddenText")}
          variant="ghost"
          className="-mb-1 -ml-1 size-6 text-muted-foreground [&_svg]:size-3.5"
          onClick={() => onShowHiddenText?.(hiddenTextOffset)}
        >
          <FileTextIcon />
        </IconActionButton>
      )}
    </div>
  );
}
