import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

// The tooltip of a button or link that is only an icon: `label` is also its accessible name. `render` is the button, `children` its icon.
export function ButtonTooltip({
  label,
  shortcut,
  side,
  render,
  children,
}: Pick<React.ComponentProps<typeof TooltipTrigger>, "render" | "children"> &
  Pick<React.ComponentProps<typeof TooltipContent>, "side"> & {
    label: string;
    shortcut?: string;
  }) {
  return (
    <Tooltip>
      <TooltipTrigger aria-label={label} render={render}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {shortcut && <TooltipShortcut>{shortcut}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
}
