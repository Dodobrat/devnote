import { useTranslation } from "react-i18next";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ParseKeysWithoutVariables } from "i18next";
import { ListTodoIcon, type LucideIcon, SquareKanbanIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { EDITOR_KEYS } from "~/constants/keyboard";
import { getShortcutLabel } from "~/lib/keyboard";

const TASK_VIEWS = [
  { value: "text", label: "taskViewText", Icon: ListTodoIcon },
  { value: "board", label: "taskViewBoard", Icon: SquareKanbanIcon },
] as const satisfies readonly {
  value: string;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];
export type TaskView = (typeof TASK_VIEWS)[number]["value"];

export function TaskViewToggle({
  taskView,
  onChange,
}: {
  taskView: TaskView;
  onChange: (taskView: TaskView) => void;
}) {
  const { t } = useTranslation();

  return (
    <ToggleGroup
      aria-label={t("taskView")}
      className="flex gap-0.5 rounded-md border bg-background p-px font-sans"
      value={[taskView]}
      onValueChange={([pressed]) => {
        // Nothing is pressed after a click on the current view, which stays.
        const picked = TASK_VIEWS.find(({ value }) => value === pressed);
        if (picked) onChange(picked.value);
      }}
      // The text keeps the focus and its cursor.
      onMouseDown={(event) => event.preventDefault()}
    >
      {TASK_VIEWS.map(({ value, label, Icon }) => (
        <Toggle
          key={value}
          value={value}
          render={
            <IconActionButton
              label={t(label)}
              // Of the view it switches to.
              shortcut={
                value === taskView
                  ? undefined
                  : getShortcutLabel(EDITOR_KEYS.taskView)
              }
              variant="ghost"
              className="size-6 text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground [&_svg]:size-3.5"
            />
          }
        >
          <Icon />
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
