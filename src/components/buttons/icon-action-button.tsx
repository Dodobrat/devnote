import { cn } from "cn";

import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import { Button } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

/** Icon button with a tooltip; `label` is the tooltip and the accessible name, `shortcut` is shown after it in the tooltip. */
export function IconActionButton({
  label,
  shortcut,
  variant = "outline",
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "aria-label" | "nativeButton" | "render" | "size"
> & {
  label: string;
  shortcut?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon"
            variant={variant}
            focusableWhenDisabled
            aria-label={label}
            {...props}
            className={cn(
              "data-disabled:cursor-not-allowed data-disabled:opacity-50",
              className,
            )}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut && <TooltipShortcut>{shortcut}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
}
