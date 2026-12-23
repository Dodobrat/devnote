import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import type { Command, EditorState, EditorView } from "@uiw/react-codemirror";

import {
  findNodeAround,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";
import { dispatchChanges } from "./text-edits";

// The languages offered for a code block. A block can have any other: its tag is only text.
export const CODE_BLOCKS = [
  { tag: "js", language: "JavaScript" },
  { tag: "ts", language: "TypeScript" },
  { tag: "json", language: "JSON" },
  { tag: "yaml", language: "YAML" },
  { tag: "sql", language: "SQL" },
  { tag: "bash", language: "Bash" },
] as const satisfies readonly { tag: string; language: string }[];

const PARSE_TIMEOUT_MS = 1000;

const findFencedCode = (
  state: EditorState,
  range: TextRange = state.selection.main,
) => findNodeAround({ state, range, names: ["FencedCode"] });

// Gives the code block around a range another language. Only the tag changes: what else is on its line stays.
export function setCodeLanguage({
  view,
  range,
  tag,
}: {
  view: EditorView;
  range?: TextRange;
  tag: string;
}) {
  const { state } = view;
  const from = findFencedCode(state, range)?.getChild("CodeMark")?.to;
  if (from === undefined) return false;
  const info = state.sliceDoc(from, state.doc.lineAt(from).to);
  const to = from + (/^\s*\S*/.exec(info)?.[0].length ?? 0);
  view.dispatch({ changes: { from, to, insert: tag }, userEvent: "input" });
  return true;
}

// The code in the block at a position, without the marks of a quote that the block is in.
export function getBlockCode(state: EditorState, pos: number) {
  // To the end of the text: the tree there is may stop in the middle of a long block.
  const tree =
    ensureSyntaxTree(state, state.doc.length, PARSE_TIMEOUT_MS) ??
    syntaxTree(state);
  let node: SyntaxNode | null = tree.resolveInner(pos, -1);
  while (node && !node.type.is("FencedCode")) node = node.parent;
  if (!node) return null;
  return node
    .getChildren("CodeText")
    .map(({ from, to }) => state.sliceDoc(from, to))
    .join("");
}

// Makes the selected lines a code block, or gives the block at the cursor another language. No tag is a plain block.
export function setCodeBlock(tag: string): Command {
  return (view) => {
    const { state } = view;
    const { doc, selection } = state;
    if (setCodeLanguage({ view, tag })) return true;
    const from = doc.lineAt(selection.main.from).from;
    const to = doc.lineAt(selection.main.to).to;
    const firstLine = `\`\`\`${tag}\n`;
    const changes = state.changes([
      { from, insert: firstLine },
      { from: to, insert: "\n```" },
    ]);
    view.dispatch({
      changes,
      selection: {
        anchor:
          changes.mapPos(selection.main.from, from === to ? -1 : 1) +
          (from === to ? firstLine.length : 0),
        head:
          changes.mapPos(selection.main.to, -1) +
          (from === to ? firstLine.length : 0),
      },
      scrollIntoView: true,
      userEvent: "input",
    });
    return true;
  };
}

// The code stays, as plain text.
export const removeCodeBlock: Command = (view) => {
  const { state } = view;
  const { doc } = state;
  const block = findFencedCode(state);
  if (!block) return false;
  const firstLine = doc.lineAt(block.from);
  const lastLine = doc.lineAt(block.to);
  const isClosed = block.getChildren("CodeMark").length > 1;
  dispatchChanges({
    view,
    changes: [
      { from: block.from, to: Math.min(firstLine.to + 1, doc.length) },
      ...(isClosed && lastLine.number > firstLine.number + 1
        ? [{ from: lastLine.from - 1, to: lastLine.to }]
        : isClosed
          ? [{ from: lastLine.from, to: lastLine.to }]
          : []),
    ],
  });
  return true;
};
