import { cn } from "cn";

import { Button } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

/** Icon button with a tooltip; `label` is the tooltip and the accessible name. */
export function IconActionButton({
  label,
  variant = "outline",
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "aria-label" | "nativeButton" | "render" | "size"
> & {
  label: string;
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
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
