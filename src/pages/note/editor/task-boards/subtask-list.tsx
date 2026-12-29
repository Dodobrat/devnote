import { useId } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";

import type { TaskState } from "../markdown/tasks";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TaskText } from "./task-text";
import type { TaskEditing } from "./task-text-editor";

export type SubtaskChange = { task: TaskItem; state: TaskState };

export function SubtaskList({
  subtasks,
  isFolded,
  onFold,
  editing,
  onChange,
}: Pick<BoardTask, "subtasks"> & {
  isFolded: boolean;
  onFold?: (isFolded: boolean) => void;
  editing: TaskEditing | null;
  onChange?: (change: SubtaskChange) => void;
}) {
  const { t } = useTranslation();
  const listId = useId();
  const doneCount = subtasks.filter(({ state }) => state === "done").length;

  return (
    <>
      <button
        type="button"
        aria-expanded={!isFolded}
        className="-mx-1 flex w-fit cursor-pointer items-center gap-1 rounded-sm px-1 text-xs text-muted-foreground tabular-nums outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => onFold?.(!isFolded)}
      >
        {t("tasksProgress", { done: doneCount, total: subtasks.length })}
        <ChevronDownIcon
          className={cn(
            "size-3 transition-transform",
            isFolded && "-rotate-90",
          )}
        />
      </button>
      {!isFolded && (
        <ul className="grid grid-cols-1 gap-1">
          {subtasks.map((task) => {
            const { markOffset, cardText, state, depth } = task;
            const textId = `${listId}-${markOffset}`;
            return (
              <li
                key={markOffset}
                data-mark-offset={markOffset}
                className="flex items-start gap-2"
                style={{ paddingInlineStart: `${depth}rem` }}
              >
                <input
                  type="checkbox"
                  ref={(checkbox: HTMLInputElement | null) => {
                    if (checkbox) checkbox.indeterminate = state === "started";
                  }}
                  checked={state === "done"}
                  aria-labelledby={textId}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
                  // With Shift it is in progress, as in the text.
                  onChange={({ nativeEvent }) => {
                    const clicked =
                      nativeEvent instanceof MouseEvent && nativeEvent.shiftKey
                        ? "started"
                        : "done";
                    onChange?.({
                      task,
                      state: state === clicked ? "open" : clicked,
                    });
                  }}
                />
                {editing?.markOffset === markOffset ? (
                  <div id={textId} className="min-w-0 grow">
                    {editing.editor}
                  </div>
                ) : (
                  <TaskText id={textId} cardText={cardText} state={state} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
