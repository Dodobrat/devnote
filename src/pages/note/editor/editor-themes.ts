import type { TagStyle } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { githubDarkInit, githubLightInit } from "@uiw/codemirror-theme-github";

import type { ResolvedTheme } from "~/schemas/preferences";

const styles: TagStyle[] = [
  // Their size is on the line, so an empty heading is as high as one with text.
  {
    tag: [tags.heading1, tags.heading2, tags.heading3, tags.heading4],
    fontWeight: "bold",
  },
  // The header of a table.
  { tag: tags.heading, fontWeight: "bold" },
  { tag: [tags.heading5, tags.heading6], fontWeight: "normal" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: tags.link, textDecoration: "underline" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strong, fontWeight: "bold" },
];

// Empty ones are left out of the theme, whose rules for them are important.
const settings = {
  foreground: "var(--foreground)",
  selection: "",
  selectionMatch: "",
};

// Only the colors of the text: the rest of the look is in styles/code-editor.css.
export const EDITOR_THEMES = {
  light: githubLightInit({ theme: "light", styles, settings }),
  dark: githubDarkInit({ theme: "dark", styles, settings }),
} as const satisfies Record<ResolvedTheme, unknown>;
