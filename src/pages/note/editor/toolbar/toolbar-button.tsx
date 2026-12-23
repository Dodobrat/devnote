import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import type { LucideIcon } from "lucide-react";

import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import { Button } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { getRemainingShortcutLabel, getShortcutLabel } from "~/lib/keyboard";

import { FORMATTING, type FormattingAction } from "../formatting/formatting";
import { ShortcutHint } from "./shortcut-hint";

export type ToolbarItem = {
  action: FormattingAction;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
};

export function ToolbarButton({
  action,
  label,
  Icon,
  heldModifiers,
  className,
  children,
  ...props
}: Omit<ToolbarItem, "action"> &
  Partial<Pick<ToolbarItem, "action">> &
  Omit<React.ComponentProps<typeof Button>, "size"> & {
    // Shows what is left to press of the shortcut.
    heldModifiers?: string;
  }) {
  const { t } = useTranslation();
  const command = action && FORMATTING[action];
  const shortcut = command && "key" in command ? command.key : undefined;
  const hint =
    shortcut &&
    heldModifiers &&
    getRemainingShortcutLabel({ key: shortcut, heldModifiers });

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toolbar.Button
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t(label)}
                {...props}
                className={cn(
                  "relative aria-pressed:bg-muted aria-pressed:text-foreground",
                  className,
                )}
              />
            }
          />
        }
      >
        <Icon />
        {children}
        {hint && <ShortcutHint>{hint}</ShortcutHint>}
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {t(label)}
        {shortcut && (
          <TooltipShortcut>{getShortcutLabel(shortcut)}</TooltipShortcut>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

export function ToolbarSeparator() {
  return (
    <Toolbar.Separator
      orientation="vertical"
      className="mx-1 h-5 w-px shrink-0 self-center bg-border"
    />
  );
}
