import type { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

export type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;
export type TextRange = { from: number; to: number };

// The nodes the editor looks for, by their names in the parsers. Those take any string, and one with a typo is never found.
export type NodeName =
  // Markdown
  | "Blockquote"
  | "BulletList"
  | "CodeBlock"
  | "CodeInfo"
  | "CodeMark"
  | "CodeText"
  | "Comment"
  | "CommentBlock"
  | "Emphasis"
  | "EmphasisMark"
  | "FencedCode"
  | "HTMLBlock"
  | "HTMLTag"
  | "HeaderMark"
  | "HorizontalRule"
  | "Image"
  | "InlineCode"
  | "Link"
  | "LinkMark"
  | "LinkTitle"
  | "ListItem"
  | "ListMark"
  | "OrderedList"
  | "Paragraph"
  | "QuoteMark"
  | "Strikethrough"
  | "StrikethroughMark"
  | "StrongEmphasis"
  | "Table"
  | "TableDelimiter"
  | "TableHeader"
  | "TableRow"
  | "Task"
  | "TaskMarker"
  | "URL"
  // Ours
  | "FootnoteDefinition"
  | "FootnoteLabel"
  | "FootnoteMark"
  | "FootnoteReference"
  | "Highlight"
  | "HighlightMark"
  // JavaScript
  | "CallExpression"
  | "ExpressionStatement"
  | "VariableName";

export function isNode(
  node: Pick<SyntaxNode, "type"> | null | undefined,
  name: NodeName,
) {
  return node?.type.is(name) ?? false;
}

const HEADING = /^(?:ATX|Setext)Heading([1-6])$/;

// From 1 to 6, or `undefined` when this is no heading.
export function getHeadingLevel({ name }: Pick<SyntaxNode, "name">) {
  const level = HEADING.exec(name)?.[1];
  return level ? Number(level) : undefined;
}

export function getChild(node: SyntaxNode | null | undefined, name: NodeName) {
  return node?.getChild(name) ?? null;
}

export function getChildren(node: SyntaxNode, name: NodeName) {
  return node.getChildren(name);
}

// The node itself, or the nearest one it is in.
export function findClosest(node: SyntaxNode, name: NodeName) {
  let closest: SyntaxNode | null = node;
  while (closest && !isNode(closest, name)) closest = closest.parent;
  return closest;
}

export type MarkdownExtension = NonNullable<
  NonNullable<Parameters<typeof markdown>[0]>["extensions"]
>;

const PARSE_TIMEOUT_MS = 1000;

// To the end of the text: the tree there is may stop in the middle of a long one.
export function parseWholeText(state: EditorState) {
  return (
    ensureSyntaxTree(state, state.doc.length, PARSE_TIMEOUT_MS) ??
    syntaxTree(state)
  );
}

type NodeSearch = {
  state: EditorState;
  range: TextRange;
  names: readonly NodeName[];
};

// The nodes with one of these names around the range, or in it.
export function listNodes({ state, range: { from, to }, names }: NodeSearch) {
  const nodes: SyntaxNode[] = [];
  const searchedNames: readonly string[] = names;
  syntaxTree(state).iterate({
    from,
    to,
    enter: ({ name, node }) => {
      if (searchedNames.includes(name)) nodes.push(node);
    },
  });
  return nodes;
}

export function isAround({
  node,
  range: { from, to },
}: {
  node: TextRange;
  range: TextRange;
}) {
  return node.from <= from && to <= node.to;
}

export function findNodeAround({ state, range, names }: NodeSearch) {
  return listNodes({ state, range, names }).find((node) =>
    isAround({ node, range }),
  );
}

export function findCodeBlock({ state, range }: Omit<NodeSearch, "names">) {
  return findNodeAround({ state, range, names: ["FencedCode", "CodeBlock"] });
}
