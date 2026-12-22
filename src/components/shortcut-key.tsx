import { cn } from "cn";

import { CommandShortcut } from "~/components/ui/command";

export function ShortcutKey({
  className,
  ...props
}: React.ComponentProps<typeof CommandShortcut>) {
  return (
    <CommandShortcut
      className={cn("rounded border px-1", className)}
      {...props}
    />
  );
}
