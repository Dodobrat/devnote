import { StateField, type Text } from "@uiw/react-codemirror";

import type { MarkdownExtension } from "../syntax-tree";

const OPEN_BRACKET = "[".charCodeAt(0);
const CARET = "^".charCodeAt(0);

// `[^1]`. With an address after it, it is a link.
const REFERENCE = /^\[\^[^\s[\]]+\](?!\()/;
// `[^1]: `, at the start of a line.
const DEFINITION = /^\[\^([^\s[\]]+)\]:[ \t]*/;
const DEFINITION_LINE = /^[ \t>]*\[\^([^\s[\]]+)\]:[ \t]*/;
const CODE_FENCE = /^[ \t>]*(?:`{3}|~{3})/;

// How far the next paragraphs of a footnote are indented.
const DEFINITION_INDENT = 4;

export const footnoteParser: MarkdownExtension = {
  defineNodes: [
    { name: "FootnoteReference" },
    {
      name: "FootnoteDefinition",
      block: true,
      composite: (_context, line, indent) => {
        const isBlank = line.next < 0;
        if (!isBlank && line.indent < line.baseIndent + indent) return false;
        line.moveBaseColumn(line.baseIndent + indent);
        return true;
      },
    },
    { name: "FootnoteLabel" },
    { name: "FootnoteMark" },
  ],
  parseBlock: [
    {
      name: "FootnoteDefinition",
      parse: (context, line) => {
        const mark = DEFINITION.exec(line.text.slice(line.pos))?.[0];
        if (!mark) return false;
        const from = context.lineStart + line.pos;
        const to = from + mark.trimEnd().length;
        context.startComposite(
          "FootnoteDefinition",
          line.pos,
          DEFINITION_INDENT,
        );
        context.addElement(
          context.elt("FootnoteLabel", from, to, [
            context.elt("FootnoteMark", from, from + "[^".length),
            context.elt("FootnoteMark", to - "]:".length, to),
          ]),
        );
        line.moveBase(line.pos + mark.length);
        return null;
      },
      // The next one starts right below, without an empty line between them.
      endLeaf: (_context, line) => DEFINITION.test(line.text.slice(line.pos)),
    },
  ],
  parseInline: [
    {
      name: "FootnoteReference",
      before: "Link",
      parse: (context, next, pos) => {
        if (next !== OPEN_BRACKET || context.char(pos + 1) !== CARET) return -1;
        const text = REFERENCE.exec(context.slice(pos, context.end))?.[0];
        if (!text) return -1;
        const to = pos + text.length;
        return context.addElement(
          context.elt("FootnoteReference", pos, to, [
            context.elt("FootnoteMark", pos, pos + "[^".length),
            context.elt("FootnoteMark", to - "]".length, to),
          ]),
        );
      },
    },
  ],
};

// As GitHub does, labels are the same in any case.
const normalizeLabel = (label: string) => label.toLowerCase();

const listDefinitions = (doc: Text) => {
  const definitions = new Map<string, number>();
  let lineStart = 0;
  let isInCode = false;
  for (const line of doc.iterLines()) {
    if (CODE_FENCE.test(line)) isInCode = !isInCode;
    const match = isInCode ? null : DEFINITION_LINE.exec(line);
    const writtenLabel = match?.[1];
    if (match && writtenLabel) {
      const label = normalizeLabel(writtenLabel);
      if (!definitions.has(label))
        definitions.set(label, lineStart + match[0].length);
    }
    lineStart += line.length + 1;
  }
  return definitions;
};

// Where the text of each footnote starts, by its label. Read from the text and not from the syntax tree, which may not reach the
// end of a long note, where they usually are.
export const footnoteDefinitions = StateField.define({
  create: ({ doc }) => listDefinitions(doc),
  update: (definitions, { docChanged, newDoc }) =>
    docChanged ? listDefinitions(newDoc) : definitions,
});

export function findDefinition({
  definitions,
  label,
}: {
  definitions: ReadonlyMap<string, number>;
  label: string;
}) {
  return definitions.get(normalizeLabel(label));
}

export function isSameLabel(one: string, other: string) {
  return normalizeLabel(one) === normalizeLabel(other);
}

export function isDefinition(line: string) {
  return DEFINITION_LINE.test(line);
}
