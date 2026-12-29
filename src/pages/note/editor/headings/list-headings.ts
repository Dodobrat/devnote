import type { EditorState } from "@uiw/react-codemirror";

import {
  getHeadingLevel,
  isNode,
  type NodeName,
  parseWholeText,
  type SyntaxNode,
} from "../syntax-tree";

export type Heading = {
  // The start of its line.
  from: number;
  level: number;
  // Without its marks.
  text: string;
  // What folding it hides: from the end of its line to the end of the last block below it, those with smaller headings included.
  section: { from: number; to: number };
  isFoldable: boolean;
};

// What is not a part of the text a heading shows.
const HIDDEN_NODES: readonly string[] = [
  "CodeMark",
  "Comment",
  "EmphasisMark",
  "FootnoteReference",
  "HTMLTag",
  "HeaderMark",
  "HighlightMark",
  "LinkMark",
  "LinkTitle",
  "StrikethroughMark",
] as const satisfies readonly NodeName[];

const getText = (state: EditorState, heading: SyntaxNode) => {
  let text = "";
  let pos = heading.from;
  heading.toTree().iterate({
    enter: ({ name, node }) => {
      const isAddress =
        isNode(node, "URL") &&
        (isNode(node.parent, "Link") || isNode(node.parent, "Image"));
      if (!isAddress && !HIDDEN_NODES.includes(name)) return true;
      text += state.sliceDoc(pos, heading.from + node.from);
      pos = heading.from + node.to;
      return false;
    },
  });
  return (text + state.sliceDoc(pos, heading.to)).trim();
};

// The headings of the note itself, in order: one in a quote or a list has no section of its own.
export function listHeadings(state: EditorState): Heading[] {
  const headings: Heading[] = [];
  // Those whose section is not over yet, each with a higher level than the one before.
  let open: Heading[] = [];
  let lastBlockEnd = 0;
  const endSections = (level: number) => {
    for (const heading of open)
      if (heading.level >= level && heading.isFoldable)
        heading.section.to = lastBlockEnd;
    open = open.filter((heading) => heading.level < level);
  };

  let block = parseWholeText(state).topNode.firstChild;
  for (; block; block = block.nextSibling) {
    const level = getHeadingLevel(block);
    if (level) endSections(level);
    for (const heading of open) heading.isFoldable = true;
    if (level) {
      const line = state.doc.lineAt(block.from);
      const heading = {
        from: line.from,
        level,
        text: getText(state, block),
        section: { from: line.to, to: line.to },
        isFoldable: false,
      };
      headings.push(heading);
      open.push(heading);
    }
    lastBlockEnd = block.to;
  }
  endSections(1);
  return headings;
}
