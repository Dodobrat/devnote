import type { ParseKeysWithoutVariables } from "i18next";
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  type LucideIcon,
} from "lucide-react";

import type { ItemColor } from "~/schemas/notes/appearance";

import type { TaskState } from "../markdown/tasks";

// From left to right.
export const TASK_STATES = [
  "open",
  "started",
  "done",
] as const satisfies TaskState[];

export const TASK_COLUMNS = {
  open: { label: "tasksOpen", Icon: CircleDashedIcon, color: "blue" },
  started: { label: "tasksStarted", Icon: CircleDotIcon, color: "orange" },
  done: { label: "tasksDone", Icon: CircleCheckIcon, color: "green" },
} as const satisfies Record<
  TaskState,
  { label: ParseKeysWithoutVariables; Icon: LucideIcon; color: ItemColor }
>;
