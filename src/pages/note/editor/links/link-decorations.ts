import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Decoration, WidgetType } from "@uiw/react-codemirror";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";

import { getAppPath, OPENABLE_ADDRESS } from "./find-link";

export const LINK_CLASS = "cm-link-text";
export const PLAIN_LINK_TEXT = Decoration.mark({ class: LINK_CLASS });

export function createLinkDecoration(address: string) {
  if (!OPENABLE_ADDRESS.test(address)) return PLAIN_LINK_TEXT;
  return Decoration.mark({
    tagName: "a",
    class: LINK_CLASS,
    // Not draggable: a drag that starts on a link selects text.
    attributes: { href: address, draggable: "false" },
  });
}

class LinkIconWidget extends WidgetType {
  readonly isExternal: boolean;

  constructor(isExternal: boolean) {
    super();
    this.isExternal = isExternal;
  }

  eq(other: LinkIconWidget) {
    return this.isExternal === other.isExternal;
  }

  toDOM() {
    const icon = document.createElement("span");
    icon.className = "cm-link-icon";
    const svg = document.createElement("span");
    // Never unmounted, as the icons in the links to notes.
    createRoot(svg).render(
      createElement(this.isExternal ? ArrowUpRightIcon : ArrowRightIcon),
    );
    // A word joiner, so the icon is never alone on the next line.
    icon.append("\u{2060}", svg);
    return icon;
  }
}

const createIconDecoration = (isExternal: boolean) =>
  Decoration.widget({ widget: new LinkIconWidget(isExternal), side: 1 });

const LINK_ICONS = {
  external: createIconDecoration(true),
  internal: createIconDecoration(false),
} as const;

// What is after a link that can be opened: whether it goes to a page of the app or leaves it.
export function createLinkIcon(address: string) {
  if (!OPENABLE_ADDRESS.test(address)) return null;
  return getAppPath(address) ? LINK_ICONS.internal : LINK_ICONS.external;
}
