import { type Extension, hoverTooltip } from "@uiw/react-codemirror";

import { createTextPreview, HOVER_TIME_MS } from "../links/link-previews";
import { isNode, parseWholeText, type SyntaxNode } from "../syntax-tree";
import { findFootnoteReference } from "./footnotes";

// The text of a footnote, where the reference to it is.
export const footnotePreviews: Extension = hoverTooltip(
  ({ state }, pos) => {
    const reference = findFootnoteReference(state, pos);
    if (reference?.textFrom === undefined) return null;
    const { from, to, textFrom } = reference;

    let node: SyntaxNode | null = parseWholeText(state).resolveInner(
      textFrom,
      -1,
    );
    while (node && !isNode(node, "FootnoteDefinition")) node = node.parent;
    const text = node && state.sliceDoc(textFrom, node.to);
    if (!text?.trim()) return null;
    return {
      pos: from,
      end: to,
      create: (view) => {
        const preview = createTextPreview({
          view,
          // Without the indent of its next paragraphs, which would make them code.
          text: text.replace(/^(?: {1,4}|\t)/gm, ""),
        });
        preview.dom.classList.add("cm-footnote-preview");
        return preview;
      },
    };
  },
  { hoverTime: HOVER_TIME_MS, hideOnChange: true },
);
