import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import type { LucideIcon } from "lucide-react";

import { ButtonTooltip } from "~/components/buttons/button-tooltip";
import { Button } from "~/components/ui/button";
import {
  getRemainingShortcutLabel,
  getShortcutLabel,
  type HeldModifiers,
} from "~/lib/keyboard";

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
    heldModifiers?: HeldModifiers;
  }) {
  const { t } = useTranslation();
  const command = action && FORMATTING[action];
  const shortcut = command && "key" in command ? command.key : undefined;
  const hint =
    shortcut &&
    heldModifiers &&
    getRemainingShortcutLabel({ key: shortcut, heldModifiers });

  return (
    <ButtonTooltip
      label={t(label)}
      shortcut={shortcut && getShortcutLabel(shortcut)}
      side="bottom"
      render={
        <Toolbar.Button
          render={
            <Button
              variant="ghost"
              size="icon-sm"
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
    </ButtonTooltip>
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
