import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import type { LucideIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { getShortcutLabel } from "~/lib/keyboard";

import { FORMATTING, type FormattingAction } from "../formatting/formatting";

export type ToolbarItem = {
  action: FormattingAction;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
};

export function ToolbarButton({
  action,
  label,
  Icon,
  className,
  children,
  ...props
}: Omit<ToolbarItem, "action"> &
  Partial<Pick<ToolbarItem, "action">> &
  Omit<React.ComponentProps<typeof Button>, "size">) {
  const { t } = useTranslation();
  const command = action && FORMATTING[action];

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
                  "aria-pressed:bg-muted aria-pressed:text-foreground",
                  className,
                )}
              />
            }
          />
        }
      >
        <Icon />
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {t(label)}
        {command && "key" in command && (
          <kbd className="font-sans opacity-70">
            {getShortcutLabel(command.key)}
          </kbd>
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
