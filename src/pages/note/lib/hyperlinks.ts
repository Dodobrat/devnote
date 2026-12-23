import {
  hyperLinkExtension,
  hyperLinkStyle,
} from "@uiw/codemirror-extensions-hyper-link";
import type { Extension } from "@uiw/react-codemirror";

// Web addresses, and paths of the app itself. Not the address of a markdown link, which `markdownPreview` hides.
const LINK =
  /(?<!\]\()(?:https?:\/\/[^\s]+|\/(?:note\/(?:new|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})|app\/(?:changelog|settings)))/gi;

// Punctuation after a link belongs to the sentence, not to the address.
const TRAILING_PUNCTUATION = /[.,;!?)'"\]]$/;

export const OPEN_LINK_ICON = "↗";

export const hyperlinks: Extension = [
  hyperLinkExtension({
    regexp: LINK,
    // The icon of `markdownPreview`, so all links open with the same one.
    anchor: (link) => {
      link.className = "cm-open-link";
      link.textContent = OPEN_LINK_ICON;
      return link;
    },
    handle: (value) => value.trim().replace(TRAILING_PUNCTUATION, ""),
  }),
  hyperLinkStyle,
];
