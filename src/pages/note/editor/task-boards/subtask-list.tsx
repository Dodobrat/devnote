import { useTranslation } from "react-i18next";

import type { TaskState } from "../markdown/tasks";
import type { BoardTask, TaskItem } from "./find-task-lists";
import { TaskText } from "./task-text";

export type SubtaskChange = { task: TaskItem; state: TaskState };

export function SubtaskList({
  subtasks,
  onChange,
}: Pick<BoardTask, "subtasks"> & {
  onChange?: (change: SubtaskChange) => void;
}) {
  const { t } = useTranslation();
  const doneCount = subtasks.filter(({ state }) => state === "done").length;

  return (
    <>
      <p className="text-xs text-muted-foreground tabular-nums">
        {t("tasksProgress", { done: doneCount, total: subtasks.length })}
      </p>
      <ul className="grid grid-cols-1 gap-1">
        {subtasks.map((task) => {
          const { markOffset, text, state, depth } = task;
          return (
            <li
              key={markOffset}
              className="flex items-start gap-2"
              style={{ paddingInlineStart: `${depth}rem` }}
            >
              <input
                type="checkbox"
                ref={(checkbox: HTMLInputElement | null) => {
                  if (checkbox) checkbox.indeterminate = state === "started";
                }}
                checked={state === "done"}
                aria-label={text || t("tasksNoText")}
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
              <TaskText text={text} state={state} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
