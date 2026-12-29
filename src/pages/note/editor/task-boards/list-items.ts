import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

import { getChild, isNode, type SyntaxNode } from "../syntax-tree";

export type ListItem = {
  // From its mark to the end of its last line, with all that is nested in it.
  from: number;
  to: number;
  // What is before its mark in the line.
  indent: number;
  // `-`, or a number.
  mark: string;
};

export function findListItem(state: EditorState, pos: number) {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1);
  while (node && !isNode(node, "ListItem")) node = node.parent;
  return node;
}

export function readListItem(state: EditorState, node: SyntaxNode): ListItem {
  const { doc } = state;
  const mark = getChild(node, "ListMark");
  let lastLine = doc.lineAt(node.to);
  // The space between two items belongs to neither.
  while (lastLine.from > node.from && !lastLine.text.trim())
    lastLine = doc.line(lastLine.number - 1);
  return {
    from: node.from,
    to: lastLine.to,
    indent: node.from - doc.lineAt(node.from).from,
    mark: mark ? state.sliceDoc(mark.from, mark.to) : "",
  };
}

// The text of an item in the place of another one: with its number, and with what is nested in it still below its text when that number is
// longer or shorter.
export function fitInPlace({
  text,
  item,
  place,
}: {
  text: string;
  item: ListItem;
  place: ListItem;
}) {
  const [firstLine = "", ...lines] = text.split("\n");
  const shift =
    place.indent + place.mark.length - (item.indent + item.mark.length);
  const extraSpaces = new RegExp(`^ {0,${Math.max(-shift, 0)}}`);
  return [
    place.mark + firstLine.slice(item.mark.length),
    ...lines.map((line) =>
      shift > 0 && line.trim()
        ? " ".repeat(shift) + line
        : line.replace(extraSpaces, ""),
    ),
  ].join("\n");
}
