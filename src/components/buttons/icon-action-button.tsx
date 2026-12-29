import { cn } from "cn";

import { Button } from "~/components/ui/button";

import { ButtonTooltip } from "./button-tooltip";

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
    <ButtonTooltip
      label={label}
      shortcut={shortcut}
      render={
        <Button
          size="icon"
          variant={variant}
          focusableWhenDisabled
          {...props}
          className={cn(
            "data-disabled:cursor-not-allowed data-disabled:opacity-50",
            className,
          )}
        />
      }
    >
      {children}
    </ButtonTooltip>
  );
}
