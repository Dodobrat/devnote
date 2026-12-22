import {
  hyperLinkExtension,
  hyperLinkStyle,
} from "@uiw/codemirror-extensions-hyper-link";
import type { Extension } from "@uiw/react-codemirror";

// Web addresses, and paths of the app itself.
const LINK =
  /https?:\/\/[^\s]+|\/(?:note\/(?:new|welcome|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})|app\/(?:changelog|settings))/gi;

// Punctuation after a link belongs to the sentence, not to the address.
const TRAILING_PUNCTUATION = /[.,;!?)'"\]]$/;

export const hyperlinks: Extension = [
  hyperLinkExtension({
    regexp: LINK,
    handle: (value) => value.trim().replace(TRAILING_PUNCTUATION, ""),
  }),
  hyperLinkStyle,
];
