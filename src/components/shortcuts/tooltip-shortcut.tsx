import { cn } from "cn";

// The keys of a shortcut in a tooltip, whose colors are those of the page the other way around.
export function TooltipShortcut({
  className,
  ...props
}: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        // Over the arrow of the tooltip, which reaches into it.
        "z-51! border border-background/40 bg-background/15 px-1 font-sans",
        className,
      )}
      {...props}
    />
  );
}
