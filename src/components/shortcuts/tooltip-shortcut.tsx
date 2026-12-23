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
        "border border-background/40 bg-background/15 px-1 font-sans",
        className,
      )}
      {...props}
    />
  );
}
