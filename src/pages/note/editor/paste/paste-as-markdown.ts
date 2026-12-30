import {
  EditorSelection,
  type EditorState,
  EditorView,
  type SelectionRange,
} from "@uiw/react-codemirror";

import { RICH_TEXT_MARK } from "~/constants/rich-text";

import { findCodeBlock, findNodeAround } from "../syntax-tree";
import { convertHtmlToMarkdown } from "./html-to-markdown";

const ONLY_AN_ADDRESS = /^(?:https?:\/\/|mailto:)\S+$/i;
// VS Code has the colors of its theme in the HTML, and this beside it.
const CODE_EDITOR_TYPE = "vscode-editor-data";

const LIST_ITEM = /^(?:[-*+]|\d+[.)])[ \t]+/;
const EMPTY_LIST_ITEM = /^[ \t>]*(?:[-*+]|\d+[.)])[ \t]+(?:\[.\][ \t]*)?$/;
const EMPTY_HEADING = /^[ \t>]*#{1,6}[ \t]+$/;

const isInCode = (state: EditorState, range: SelectionRange) =>
  Boolean(
    findCodeBlock({ state, range }) ??
    findNodeAround({ state, range, names: ["InlineCode"] }),
  );

// Headings, lists and the like start on a line of their own, and stay in the list or the quote the cursor is in.
const createBlockChange = ({
  state: { doc },
  range,
  markdown,
}: {
  state: EditorState;
  range: SelectionRange;
  markdown: string;
}) => {
  const line = doc.lineAt(range.from);
  const before = doc.sliceString(line.from, range.from);
  const after = doc.sliceString(range.to, doc.lineAt(range.to).to);
  const outerPrefix = /^[ \t>]*/.exec(before)?.[0] ?? "";
  const isInEmptyItem = EMPTY_LIST_ITEM.test(before);
  // The pasted text has the mark already.
  const replacesMark =
    (isInEmptyItem && LIST_ITEM.test(markdown)) ||
    (EMPTY_HEADING.test(before) && markdown.startsWith("#"));
  const isAtStart = before === outerPrefix || isInEmptyItem || replacesMark;

  const prefix =
    isInEmptyItem && !replacesMark
      ? outerPrefix +
        " ".repeat(
          LIST_ITEM.exec(before.slice(outerPrefix.length))?.[0].length ?? 0,
        )
      : outerPrefix;
  const gap = `\n${prefix.trimEnd()}\n${prefix}`;
  const text = markdown.replace(/\n(?=(.?))/g, (_break, next: string) =>
    next ? `\n${prefix}` : `\n${prefix.trimEnd()}`,
  );
  return {
    from: replacesMark ? line.from + outerPrefix.length : range.from,
    to: range.to,
    insert: (isAtStart ? "" : gap) + text + (after.trim() ? gap : ""),
  };
};

// Text copied with its formats, as from a web page or a document, is pasted as markdown. A browser leaves the formats out when it
// pastes without them (`Mod-Shift-v`), so that is how to get only the text.
export const pasteAsMarkdown = EditorView.domEventHandlers({
  paste: ({ clipboardData }, view) => {
    const { state } = view;
    const text = clipboardData?.getData("text/plain").trim();
    const html = clipboardData?.getData("text/html");
    if (
      !text ||
      !html ||
      state.readOnly ||
      // With the text of a link selected, an address becomes its address.
      ONLY_AN_ADDRESS.test(text) ||
      clipboardData?.types.includes(CODE_EDITOR_TYPE) ||
      // The text beside it is the markdown of a note.
      html.includes(RICH_TEXT_MARK) ||
      state.selection.ranges.some((range) => isInCode(state, range))
    )
      return false;

    const converted = convertHtmlToMarkdown(html);
    if (!converted) return false;
    const { markdown, isInline } = converted;
    const update = state.changeByRange((range) => {
      const changes = isInline
        ? { from: range.from, to: range.to, insert: markdown }
        : createBlockChange({ state, range, markdown });
      return {
        changes,
        range: EditorSelection.cursor(changes.from + changes.insert.length),
      };
    });
    view.dispatch(update, { scrollIntoView: true, userEvent: "input.paste" });
    return true;
  },
});
