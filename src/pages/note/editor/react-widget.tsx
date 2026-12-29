import { createRoot, type Root } from "react-dom/client";
import { type EditorView, WidgetType } from "@uiw/react-codemirror";

import { TooltipProvider } from "~/components/ui/tooltip";
import { TOOLTIP_DELAY_MS } from "~/constants/tooltip";

const roots = new WeakMap<HTMLElement, Root>();

export type WidgetProps = { view: EditorView; dom: HTMLElement };

// A widget in the text that is a React root of its own, as the search panel is.
export abstract class ReactWidget extends WidgetType {
  // An element that is only in its line keeps the cursor beside it in place.
  readonly tagName: "div" | "span" = "span";

  abstract render(props: WidgetProps): React.ReactNode;

  toDOM(view: EditorView) {
    const dom = document.createElement(this.tagName);
    roots.set(dom, createRoot(dom));
    this.updateDOM(dom, view);
    return dom;
  }

  updateDOM(dom: HTMLElement, view: EditorView) {
    roots
      .get(dom)
      ?.render(
        <TooltipProvider delay={TOOLTIP_DELAY_MS}>
          {this.render({ view, dom })}
        </TooltipProvider>,
      );
    return true;
  }

  destroy(dom: HTMLElement) {
    // Not during the render of React's that may have removed it.
    queueMicrotask(() => roots.get(dom)?.unmount());
  }
}
