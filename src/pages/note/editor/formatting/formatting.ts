import {
  type Command,
  type EditorState,
  type Extension,
  Prec,
} from "@uiw/react-codemirror";

import { type EditorKey, FORMATTING_KEYS } from "~/constants/keyboard";

import { createKeymap } from "../create-keymap";
import { insertFootnote } from "../footnotes/footnotes";
import { findCodeBlock, findNodeAround } from "../syntax-tree";
import { insertRunnableBlock } from "./code-blocks";
import { findCommentAround, toggleTextComment } from "./comments";
import { editLink, findLinkAround } from "./edit-link";
import {
  INLINE_FORMATS,
  type InlineFormat,
  toggleInlineFormat,
} from "./inline-formats";
import {
  type LineFormat,
  parseLineStart,
  QUOTE_START,
  setLineFormat,
  toggleQuote,
  toggleTasks,
} from "./line-formats";
import { insertBlock } from "./text-edits";

export type Format =
  InlineFormat | LineFormat | "quote" | "codeBlock" | "link" | "comment";

type FormattingCommand = { key?: EditorKey; run: Command };

export const FORMATTING = {
  bold: { key: FORMATTING_KEYS.bold, run: toggleInlineFormat("bold") },
  italic: { key: FORMATTING_KEYS.italic, run: toggleInlineFormat("italic") },
  strikethrough: {
    key: FORMATTING_KEYS.strikethrough,
    run: toggleInlineFormat("strikethrough"),
  },
  highlight: {
    key: FORMATTING_KEYS.highlight,
    run: toggleInlineFormat("highlight"),
  },
  inlineCode: {
    key: FORMATTING_KEYS.inlineCode,
    run: toggleInlineFormat("inlineCode"),
  },
  text: { key: FORMATTING_KEYS.text, run: setLineFormat(null) },
  heading1: { key: FORMATTING_KEYS.heading1, run: setLineFormat("heading1") },
  heading2: { key: FORMATTING_KEYS.heading2, run: setLineFormat("heading2") },
  heading3: { key: FORMATTING_KEYS.heading3, run: setLineFormat("heading3") },
  heading4: { key: FORMATTING_KEYS.heading4, run: setLineFormat("heading4") },
  heading5: { key: FORMATTING_KEYS.heading5, run: setLineFormat("heading5") },
  heading6: { key: FORMATTING_KEYS.heading6, run: setLineFormat("heading6") },
  numberedList: {
    key: FORMATTING_KEYS.numberedList,
    run: setLineFormat("numberedList"),
  },
  bulletList: {
    key: FORMATTING_KEYS.bulletList,
    run: setLineFormat("bulletList"),
  },
  taskList: { key: FORMATTING_KEYS.taskList, run: setLineFormat("taskList") },
  taskDone: { key: FORMATTING_KEYS.taskDone, run: toggleTasks("done") },
  taskStarted: {
    key: FORMATTING_KEYS.taskStarted,
    run: toggleTasks("started"),
  },
  link: { key: FORMATTING_KEYS.link, run: editLink },
  quote: { key: FORMATTING_KEYS.quote, run: toggleQuote },
  comment: { key: FORMATTING_KEYS.comment, run: toggleTextComment },
  footnote: { key: FORMATTING_KEYS.footnote, run: insertFootnote },
  runnableCode: {
    key: FORMATTING_KEYS.runnableCode,
    run: insertRunnableBlock,
  },
  horizontalRule: { run: insertBlock("---\n#{}") },
  table: {
    run: insertBlock(
      "| #{Header 1} | #{Header 2} |\n| --- | --- |\n| #{Cell 1} | #{Cell 2} |\n",
    ),
  },
} as const satisfies Record<string, FormattingCommand>;
export type FormattingAction = keyof typeof FORMATTING;

// What can be a part of a line.
const INLINE_ACTIONS = [
  "bold",
  "italic",
  "strikethrough",
  "highlight",
  "inlineCode",
  "link",
  "comment",
] as const satisfies readonly FormattingAction[];

// Over CodeMirror's own keys. The app has some of these too (the sidebar), so the event stops here.
const bindFormatting = (commands: readonly FormattingCommand[]): Extension =>
  Prec.high(
    createKeymap(
      commands.flatMap(({ key, run }) =>
        key ? [{ key, run, preventDefault: true, stopPropagation: true }] : [],
      ),
    ),
  );

export const formattingKeyBindings = bindFormatting(Object.values(FORMATTING));
export const inlineFormattingKeyBindings = bindFormatting(
  INLINE_ACTIONS.map((action) => FORMATTING[action]),
);

// The formats of the text at the cursor, or of all the selected text.
export function getActiveFormats(state: EditorState): Format[] {
  const { main } = state.selection;
  if (findCodeBlock({ state, range: main })) return ["codeBlock"];

  const line = state.doc.lineAt(main.head);
  const { format } = parseLineStart(line.text);
  const inlineFormats = (Object.keys(INLINE_FORMATS) as InlineFormat[]).filter(
    (name) =>
      findNodeAround({
        state,
        range: main,
        names: [INLINE_FORMATS[name].node],
      }),
  );
  return [
    ...inlineFormats,
    ...(format ? [format] : []),
    ...(QUOTE_START.test(line.text) ? (["quote"] as const) : []),
    ...(findLinkAround({ state, range: main }) ? (["link"] as const) : []),
    ...(findCommentAround({ state, range: main })
      ? (["comment"] as const)
      : []),
  ];
}
