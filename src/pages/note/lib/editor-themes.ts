import type { TagStyle } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { githubDarkInit, githubLightInit } from "@uiw/codemirror-theme-github";

import type { ResolvedTheme } from "~/schemas/preferences";

const styles: TagStyle[] = [
  {
    tag: tags.heading1,
    fontSize: "2.25em",
    lineHeight: "1.17",
    fontWeight: "bold",
  },
  {
    tag: tags.heading2,
    fontSize: "1.5em",
    lineHeight: "1.3",
    fontWeight: "bold",
  },
  {
    tag: tags.heading3,
    fontSize: "1.25em",
    lineHeight: "1.6",
    fontWeight: "bold",
  },
  { tag: tags.heading4, fontWeight: "bold" },
  { tag: [tags.heading5, tags.heading6], fontWeight: "normal" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: tags.link, textDecoration: "underline" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strong, fontWeight: "bold" },
];

const settings = { foreground: "var(--foreground)" };

// Only the colors of the text: the rest of the look is in styles/code-editor.css.
export const EDITOR_THEMES = {
  light: githubLightInit({ theme: "light", styles, settings }),
  dark: githubDarkInit({ theme: "dark", styles, settings }),
} as const satisfies Record<ResolvedTheme, unknown>;
