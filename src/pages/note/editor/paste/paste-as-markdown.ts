import {
  EditorSelection,
  type EditorState,
  EditorView,
  type SelectionRange,
} from "@uiw/react-codemirror";

import { RICH_TEXT_MARK } from "~/constants/rich-text";

import { type LineFormat, parseLineStart } from "../formatting/line-formats";
import { findNodeAround } from "../syntax-tree";
import { convertHtmlToMarkdown } from "./html-to-markdown";
import { prefixNextLines } from "./write-markdown";

const ONLY_AN_ADDRESS = /^(?:https?:\/\/|mailto:)\S+$/i;
// VS Code has the colors of its theme in the HTML, and this beside it.
const CODE_EDITOR_TYPE = "vscode-editor-data";

const isInCode = (state: EditorState, range: SelectionRange) =>
  findNodeAround({
    state,
    range,
    names: ["FencedCode", "CodeBlock", "InlineCode"],
  }) !== undefined;

const isHeading = (format: LineFormat | null) =>
  format?.startsWith("heading") ?? false;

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
  const { format, markFrom, textFrom } = parseLineStart(before);
  const pastedFormat = parseLineStart(markdown).format;

  const isTextEmpty = textFrom === before.length;
  // The pasted text has a mark of the same kind.
  const replacesMark =
    isTextEmpty &&
    format !== null &&
    pastedFormat !== null &&
    isHeading(format) === isHeading(pastedFormat);
  const canStartHere = isTextEmpty && (replacesMark || !isHeading(format));

  // The next lines are in the item when they start below its text. Its checkbox is a part of that.
  const bullet = /^\S+[ \t]+/.exec(before.slice(markFrom))?.[0] ?? "";
  const indent = canStartHere && !replacesMark ? bullet.length : 0;
  const prefix = before.slice(0, markFrom) + " ".repeat(indent);
  const gap = `\n${prefix.trimEnd()}\n${prefix}`;
  return {
    from: replacesMark ? line.from + markFrom : range.from,
    to: range.to,
    insert:
      (canStartHere ? "" : gap) +
      prefixNextLines(markdown, prefix) +
      (after.trim() ? gap : ""),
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
