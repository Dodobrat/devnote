import { Button } from "~/components/ui/button";
import { DropdownMenuTrigger } from "~/components/ui/dropdown-menu";

import { ButtonTooltip } from "./button-tooltip";

// `IconActionButton` for a button that opens the `DropdownMenu` it is in.
export function IconMenuTrigger({
  label,
  variant = "outline",
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "aria-label" | "render" | "size"
> & {
  label: string;
}) {
  return (
    <ButtonTooltip
      label={label}
      render={
        <DropdownMenuTrigger
          render={<Button size="icon" variant={variant} {...props} />}
        />
      }
    >
      {children}
    </ButtonTooltip>
  );
}
