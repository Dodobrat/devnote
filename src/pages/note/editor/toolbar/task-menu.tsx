import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { ChevronDownIcon, ListTodoIcon, SquareKanbanIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { EDITOR_KEYS } from "~/constants/keyboard";
import { getShortcutLabel } from "~/lib/keyboard";

import { FORMATTING } from "../formatting/formatting";
import { insertTaskBoard } from "../task-boards/task-boards";
import type { TextStyleMenu } from "./text-style-menu";
import { ToolbarButton } from "./toolbar-button";

// Tasks as a list or as a board.
export function TaskMenu({
  view,
  activeFormats,
  heldModifiers,
  onRun,
}: React.ComponentProps<typeof TextStyleMenu>) {
  const { t } = useTranslation();
  const isInTaskList = activeFormats.includes("taskList");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarButton
            action="taskList"
            label="formatTasks"
            Icon={ListTodoIcon}
            heldModifiers={heldModifiers}
            className={cn("w-auto gap-0.5 px-1.5", isInTaskList && "bg-muted")}
          >
            <ChevronDownIcon className="size-3" />
          </ToolbarButton>
        }
      />
      <DropdownMenuContent
        className="w-68"
        // A new board has taken the focus.
        finalFocus={() =>
          !view?.contentDOM.contains(document.activeElement) && view?.contentDOM
        }
      >
        <DropdownMenuCheckboxItem
          checked={isInTaskList}
          closeOnClick
          onClick={() => onRun("taskList")}
        >
          <ListTodoIcon />
          {t("formatTaskList")}
          <DropdownMenuShortcut className="tracking-normal">
            {getShortcutLabel(FORMATTING.taskList.key)}
          </DropdownMenuShortcut>
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem
          // As wide as the one above, which has room for its check.
          className="pr-8"
          onClick={() => view && insertTaskBoard(view)}
        >
          <SquareKanbanIcon />
          {t("taskBoard")}
          {/* Its keys only switch a list there is. */}
          {isInTaskList && (
            <DropdownMenuShortcut className="tracking-normal">
              {getShortcutLabel(EDITOR_KEYS.taskView)}
            </DropdownMenuShortcut>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
