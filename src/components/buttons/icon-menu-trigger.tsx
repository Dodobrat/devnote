import { Button } from "~/components/ui/button";
import { DropdownMenuTrigger } from "~/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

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
    <Tooltip>
      <TooltipTrigger
        render={
          <DropdownMenuTrigger
            render={
              <Button
                size="icon"
                variant={variant}
                aria-label={label}
                {...props}
              />
            }
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
