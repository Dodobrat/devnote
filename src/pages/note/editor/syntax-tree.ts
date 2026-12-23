import type { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

export type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;
export type TextRange = { from: number; to: number };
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
  names: readonly string[];
};

// The nodes with one of these names around the range, or in it.
export function listNodes({ state, range: { from, to }, names }: NodeSearch) {
  const nodes: SyntaxNode[] = [];
  syntaxTree(state).iterate({
    from,
    to,
    enter: ({ name, node }) => {
      if (names.includes(name)) nodes.push(node);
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
