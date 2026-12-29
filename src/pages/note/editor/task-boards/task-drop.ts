import type { TaskState } from "../markdown/tasks";
import type { BoardTask } from "./find-task-lists";

export type TaskDrop = {
  state: TaskState;
  // The task whose lines it goes next to. `null` when its own lines stay where they are.
  beside: { task: BoardTask; placement: "before" | "after" } | null;
  // Where it lands among the other cards of the column.
  index: number;
};

export function listOtherTasks({
  tasks,
  task,
  state,
}: {
  tasks: readonly BoardTask[];
  task: BoardTask;
  state: TaskState;
}) {
  return tasks.filter((other) => other.state === state && other.id !== task.id);
}

// Where a task lands that is let go at `index` among the other cards of a column. It stays in its own list, so between the tasks of
// another one it goes to the nearest of its own. Without an index it only changes its column. `null` when nothing changes.
export function getTaskDrop({
  tasks,
  task,
  state,
  index,
}: {
  tasks: readonly BoardTask[];
  task: BoardTask;
  state: TaskState;
  index?: number;
}): TaskDrop | null {
  const others = listOtherTasks({ tasks, task, state });
  const isBelow = (other: BoardTask) => other.markOffset > task.markOffset;
  const isInSameList = (other: BoardTask) =>
    other.listOffset === task.listOffset;
  const firstBelow = others.findIndex(isBelow);
  const ownIndex = firstBelow < 0 ? others.length : firstBelow;

  const previous = others.slice(0, index ?? ownIndex).findLast(isInSameList);
  const next = others.slice(index ?? ownIndex).find(isInSameList);
  if ((!previous || !isBelow(previous)) && (!next || isBelow(next)))
    return state === task.state
      ? null
      : { state, beside: null, index: ownIndex };

  if (next)
    return {
      state,
      beside: { task: next, placement: "before" },
      index: others.indexOf(next),
    };
  return previous
    ? {
        state,
        beside: { task: previous, placement: "after" },
        index: others.indexOf(previous) + 1,
      }
    : null;
}

// One place up or down in its column.
export function getTaskStep({
  tasks,
  task,
  step,
}: {
  tasks: readonly BoardTask[];
  task: BoardTask;
  step: "up" | "down";
}): TaskDrop | null {
  const { state } = task;
  const others = listOtherTasks({ tasks, task, state });
  const passed =
    step === "up"
      ? others.findLast(
          (other) =>
            other.listOffset === task.listOffset &&
            other.markOffset < task.markOffset,
        )
      : others.find(
          (other) =>
            other.listOffset === task.listOffset &&
            other.markOffset > task.markOffset,
        );
  if (!passed) return null;
  const index = others.indexOf(passed) + (step === "up" ? 0 : 1);
  return getTaskDrop({ tasks, task, state, index });
}
