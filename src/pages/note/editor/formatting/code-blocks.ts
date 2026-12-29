import type { Command, EditorState, EditorView } from "@uiw/react-codemirror";

import {
  findNodeAround,
  getChild,
  getChildren,
  isNode,
  parseWholeText,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";
import { dispatchChanges, insertBlock } from "./text-edits";

// The languages offered for a code block. A block can have any other: its tag is only text.
export const CODE_BLOCKS = [
  { tag: "js", language: "JavaScript" },
  { tag: "ts", language: "TypeScript" },
  { tag: "json", language: "JSON" },
  { tag: "yaml", language: "YAML" },
  { tag: "sql", language: "SQL" },
  { tag: "bash", language: "Bash" },
] as const satisfies readonly { tag: string; language: string }[];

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
  const from = getChild(findFencedCode(state, range), "CodeMark")?.to;
  if (from === undefined) return false;
  const info = state.sliceDoc(from, state.doc.lineAt(from).to);
  const to = from + (/^\s*\S*/.exec(info)?.[0].length ?? 0);
  view.dispatch({ changes: { from, to, insert: tag }, userEvent: "input" });
  return true;
}

export function findBlockAt(state: EditorState, pos: number) {
  let node: SyntaxNode | null = parseWholeText(state).resolveInner(pos, -1);
  while (node && !isNode(node, "FencedCode")) node = node.parent;
  return node;
}

// Without a closing mark, a block goes on to the end of the text.
export const isBlockClosed = (block: SyntaxNode) =>
  getChildren(block, "CodeMark").length > 1;

// The language of a block, as it is written after its first mark.
export function getCodeTag(state: EditorState, block: SyntaxNode) {
  const info = getChild(block, "CodeInfo");
  return info
    ? (state.sliceDoc(info.from, info.to).split(/\s/, 1)[0] ?? "")
    : "";
}

// The code in the block at a position, without the marks of a quote that the block is in.
export function getBlockCode(state: EditorState, pos: number) {
  const block = findBlockAt(state, pos);
  if (!block) return null;
  return getChildren(block, "CodeText")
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
    // On an empty line both marks go in at the cursor, which then belongs between them.
    const offset = from === to ? firstLine.length : 0;
    const changes = state.changes([
      { from, insert: firstLine },
      { from: to, insert: "\n```" },
    ]);
    view.dispatch({
      changes,
      selection: {
        anchor:
          changes.mapPos(selection.main.from, from === to ? -1 : 1) + offset,
        head: changes.mapPos(selection.main.to, -1) + offset,
      },
      scrollIntoView: true,
      userEvent: "input",
    });
    return true;
  };
}

// A new block below the line or the block of the cursor, which stay as they are. Only selected lines become the block.
export const insertRunnableBlock: Command = (view) => {
  const { state } = view;
  const block = findFencedCode(state);
  if (block ? !isBlockClosed(block) : !state.selection.main.empty)
    return setCodeBlock("js")(view);
  if (block) view.dispatch({ selection: { anchor: block.to } });
  return insertBlock("```js\n#{}\n```")(view);
};

// The code stays, as plain text.
export const removeCodeBlock: Command = (view) => {
  const { state } = view;
  const { doc } = state;
  const block = findFencedCode(state);
  if (!block) return false;
  const firstLine = doc.lineAt(block.from);
  const lastLine = doc.lineAt(block.to);
  // Also the line break before it, unless the first mark took it.
  const lastLineFrom =
    lastLine.number > firstLine.number + 1 ? lastLine.from - 1 : lastLine.from;
  dispatchChanges({
    view,
    changes: [
      { from: block.from, to: Math.min(firstLine.to + 1, doc.length) },
      ...(isBlockClosed(block)
        ? [{ from: lastLineFrom, to: lastLine.to }]
        : []),
    ],
  });
  return true;
};
