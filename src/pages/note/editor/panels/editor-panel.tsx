import { createRoot } from "react-dom/client";
import type { EditorView, Panel, ViewUpdate } from "@uiw/react-codemirror";
import { cn } from "cn";

import { Button } from "~/components/ui/button";

// A panel of CodeMirror as a React root of its own. What it shows is read from the view, so it renders again when `isUpdated`
// says that some of it changed.
export const createEditorPanel =
  ({
    Content,
    isUpdated,
  }: {
    Content: React.ComponentType<{ view: EditorView }>;
    isUpdated: (update: ViewUpdate) => boolean;
  }) =>
  (view: EditorView): Panel => {
    const dom = document.createElement("div");
    const root = createRoot(dom);
    const render = () => root.render(<Content view={view} />);
    render();
    return {
      dom,
      top: true,
      update: (update) => {
        if (isUpdated(update)) render();
      },
      // Not during the render of React's that may have closed it.
      destroy: () => queueMicrotask(() => root.unmount()),
    };
  };

// The box of a panel, which looks like the toolbar above it. Its width is in code-editor.css.
export function EditorPanel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "@container rounded-lg border bg-popover p-1 font-sans text-popover-foreground shadow-md",
        className,
      )}
      {...props}
    />
  );
}

// `title` instead of `IconActionButton`: the panel is a React root of its own, outside the app's tooltip provider.
export function PanelButton({
  label,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      title={label}
      className={cn("aria-pressed:bg-muted", className)}
      {...props}
    />
  );
}
