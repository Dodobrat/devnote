import { cn } from "cn";

import { Button, buttonVariants } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

type ButtonProps = React.ComponentProps<typeof Button>;

/** Icon button with a tooltip; `label` is the tooltip and the accessible name. `render` is a router `Link` it becomes instead:
 * a link that looks like the button, as Base UI's `Button` would announce it as a button. */
export function IconActionButton({
  label,
  variant = "outline",
  render,
  children,
  ...props
}: Omit<ButtonProps, "aria-label" | "nativeButton" | "render"> & {
  label: string;
  render?: React.ReactElement;
}) {
  return (
    <Tooltip>
      {render ? (
        <TooltipTrigger
          render={render}
          data-slot="button"
          aria-label={label}
          className={cn(
            buttonVariants({ variant, size: "icon" }),
            props.className,
          )}
        >
          {children}
        </TooltipTrigger>
      ) : (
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
                props.className,
              )}
            />
          }
        >
          {children}
        </TooltipTrigger>
      )}
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
