import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@uiw/react-codemirror";

export type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;
export type TextRange = { from: number; to: number };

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
