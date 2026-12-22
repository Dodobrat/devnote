import { cn } from "cn";

// The scrolling part of a `DialogContent`: the header and footer stay put while it scrolls. It bleeds into the popup's
// padding so the scrollbar sits at the popup's edge and focus rings are not clipped, a little above and below as well
// for the ring of a first or last field; with no footer after it, it also runs to the popup's bottom edge. `relative`
// keeps absolutely positioned content (`sr-only` text) inside its scroll area; without it they would stretch the
// popup's scroll height and show a second scrollbar.
export function DialogBody({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "relative -mx-4 -my-1 min-h-0 overflow-y-auto px-4 py-1 [&:not(:has(~[data-slot=dialog-footer]))]:-mb-4 [&:not(:has(~[data-slot=dialog-footer]))]:pb-4",
        className,
      )}
      {...props}
    />
  );
}
