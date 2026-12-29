import { useId } from "react";
import { useTranslation } from "react-i18next";

import type { TaskState } from "../markdown/tasks";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TaskText } from "./task-text";
import type { TaskEditing } from "./task-text-editor";

export type SubtaskChange = { task: TaskItem; state: TaskState };

export function SubtaskList({
  subtasks,
  editing,
  onChange,
}: Pick<BoardTask, "subtasks"> & {
  editing: TaskEditing | null;
  onChange?: (change: SubtaskChange) => void;
}) {
  const { t } = useTranslation();
  const listId = useId();
  const doneCount = subtasks.filter(({ state }) => state === "done").length;

  return (
    <>
      <p className="text-xs text-muted-foreground tabular-nums">
        {t("tasksProgress", { done: doneCount, total: subtasks.length })}
      </p>
      <ul className="grid grid-cols-1 gap-1">
        {subtasks.map((task) => {
          const { markOffset, text, state, depth } = task;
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
                <TaskText id={textId} text={text} state={state} />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
