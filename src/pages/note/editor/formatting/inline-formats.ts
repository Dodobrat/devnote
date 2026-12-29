import {
  type Command,
  EditorSelection,
  type EditorState,
} from "@uiw/react-codemirror";

import {
  findCodeBlock,
  findNodeAround,
  isAround,
  listNodes,
  type NodeName,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";
import { parseLineStart } from "./line-formats";
import { trimRange } from "./text-edits";

export const INLINE_FORMATS = {
  bold: { node: "StrongEmphasis", mark: "**" },
  italic: { node: "Emphasis", mark: "*" },
  strikethrough: { node: "Strikethrough", mark: "~~" },
  highlight: { node: "Highlight", mark: "==" },
  inlineCode: { node: "InlineCode", mark: "`" },
} as const satisfies Record<string, { node: NodeName; mark: string }>;
export type InlineFormat = keyof typeof INLINE_FORMATS;

// Marks do not reach over lines, and do not go around the mark of a heading or a list.
const splitInLines = (state: EditorState, { from, to }: TextRange) => {
  const parts: TextRange[] = [];
  for (let pos = from; pos <= to;) {
    const line = state.doc.lineAt(pos);
    const { textFrom } = parseLineStart(line.text);
    const part = trimRange({
      state,
      range: {
        from: Math.min(Math.max(from, line.from + textFrom), line.to),
        to: Math.min(to, line.to),
      },
    });
    if (part.from < part.to) parts.push(part);
    pos = line.to + 1;
  }
  return parts;
};

export function toggleInlineFormat(format: InlineFormat): Command {
  return (view) => {
    const { state } = view;
    const { node: nodeName, mark } = INLINE_FORMATS[format];

    const removeMarks = (node: SyntaxNode) => [
      { from: node.from, to: node.from + mark.length },
      { from: node.to - mark.length, to: node.to },
    ];
    const addMarks = ({ from, to }: TextRange) =>
      // Not around marks alone: those of another format that starts or ends at the same place.
      /[^\s*_~=`]/.test(state.sliceDoc(from, to))
        ? [
            { from, insert: mark },
            { from: to, insert: mark },
          ]
        : [];

    const update = state.changeByRange((range) => {
      if (findCodeBlock({ state, range })) return { range };

      const nodeAtCursor =
        range.empty && findNodeAround({ state, range, names: [nodeName] });
      if (nodeAtCursor) {
        const changes = state.changes(removeMarks(nodeAtCursor));
        return { range: range.map(changes), changes };
      }
      const target = range.empty ? state.wordAt(range.head) : range;
      if (!target)
        return {
          range: EditorSelection.cursor(range.head + mark.length),
          changes: { from: range.head, insert: mark + mark },
        };

      const parts = splitInLines(state, target).map((part) => {
        const nodes = listNodes({ state, range: part, names: [nodeName] });
        return {
          part,
          nodes,
          isOn: nodes.some((node) => isAround({ node, range: part })),
        };
      });
      const isOn = parts.every((part) => part.isOn);
      const changes = state.changes(
        parts.flatMap(({ part, nodes, isOn: isPartOn }) => {
          if (isOn)
            // What is around the selected part keeps the format.
            return nodes.flatMap((node) => [
              ...removeMarks(node),
              ...addMarks(
                trimRange({
                  state,
                  range: {
                    from: node.from + mark.length,
                    to: Math.max(part.from, node.from + mark.length),
                  },
                }),
              ),
              ...addMarks(
                trimRange({
                  state,
                  range: {
                    from: Math.min(part.to, node.to - mark.length),
                    to: node.to - mark.length,
                  },
                }),
              ),
            ]);
          if (isPartOn) return [];
          return [
            ...nodes.flatMap(removeMarks),
            ...addMarks({
              from: Math.min(part.from, ...nodes.map(({ from }) => from)),
              to: Math.max(part.to, ...nodes.map(({ to }) => to)),
            }),
          ];
        }),
      );
      return {
        range: range.empty
          ? EditorSelection.cursor(changes.mapPos(range.head, 1))
          : EditorSelection.range(
              changes.mapPos(range.from, 1),
              changes.mapPos(range.to, -1),
            ),
        changes,
      };
    });
    view.dispatch(
      state.update(update, { scrollIntoView: true, userEvent: "input" }),
    );
    return true;
  };
}
