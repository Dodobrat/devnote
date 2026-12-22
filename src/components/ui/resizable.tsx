import * as ResizablePrimitive from "react-resizable-panels";

import { cn } from "~/lib/utils";

function ResizablePanelGroup({ ...props }: ResizablePrimitive.GroupProps) {
  return (
    <ResizablePrimitive.Group data-slot="resizable-panel-group" {...props} />
  );
}

function ResizablePanel({ ...props }: ResizablePrimitive.PanelProps) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

function ResizableHandle({
  withHandle,
  className,
  ...props
}: ResizablePrimitive.SeparatorProps & {
  withHandle?: boolean;
}) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "after:bg-border hover:bg-border focus-visible:ring-ring relative flex w-1 items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:outline-hidden",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <div className="bg-background fixed top-1/2 z-10 flex h-16 w-3 items-center justify-center rounded-lg border-3" />
      )}
    </ResizablePrimitive.Separator>
  );
}

export const Resizable = Object.assign(ResizablePanelGroup, {
  Handle: ResizableHandle,
  Panel: ResizablePanel,
});
