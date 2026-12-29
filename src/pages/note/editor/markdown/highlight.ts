import { tags } from "@lezer/highlight";

import type { MarkdownExtension, NodeName } from "../syntax-tree";

const EQUALS_SIGN = "=".charCodeAt(0);
const HIGHLIGHT_DELIMITER = {
  resolve: "Highlight",
  mark: "HighlightMark",
} as const satisfies Record<string, NodeName>;

const isSpaceOrEnd = (character: string) => !character.trim();
const isPunctuation = (character: string) => /[\p{P}\p{S}]/u.test(character);

// `==text==`, which GFM does not have. It starts and ends by the same rules as `~~text~~`, so `a == b` stays as it is.
export const highlightParser: MarkdownExtension = {
  defineNodes: [
    { name: "Highlight" },
    { name: "HighlightMark", style: tags.processingInstruction },
  ],
  parseInline: [
    {
      name: "Highlight",
      after: "Emphasis",
      parse: (context, next, pos) => {
        const end = pos + 2;
        // Only two of them: not `===`.
        if (
          next !== EQUALS_SIGN ||
          context.char(pos + 1) !== EQUALS_SIGN ||
          context.char(pos - 1) === EQUALS_SIGN ||
          context.char(end) === EQUALS_SIGN
        )
          return -1;
        const before = context.slice(pos - 1, pos);
        const after = context.slice(end, end + 1);
        const canOpen =
          !isSpaceOrEnd(after) &&
          (!isPunctuation(after) ||
            isSpaceOrEnd(before) ||
            isPunctuation(before));
        const canClose =
          !isSpaceOrEnd(before) &&
          (!isPunctuation(before) ||
            isSpaceOrEnd(after) ||
            isPunctuation(after));
        return context.addDelimiter(
          HIGHLIGHT_DELIMITER,
          pos,
          end,
          canOpen,
          canClose,
        );
      },
    },
  ],
};
