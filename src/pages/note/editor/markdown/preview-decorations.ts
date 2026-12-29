import { syntaxTree } from "@codemirror/language";
import {
  Decoration,
  type DecorationSet,
  type EditorView,
  type Range,
  type SelectionRange,
} from "@uiw/react-codemirror";

import { parseImageAddress } from "~/lib/notes/note-images";
import { isNoteLink } from "~/lib/notes/note-links";

import {
  findDefinition,
  footnoteDefinitions,
} from "../footnotes/footnote-syntax";
import { FOOTNOTE_CLASS, getFootnoteLabel } from "../footnotes/footnotes";
import { getCodeTag, isBlockClosed } from "../formatting/code-blocks";
import { getCommentMarks } from "../formatting/comments";
import { HEADING_LEVELS } from "../formatting/line-formats";
import { type ImageInText, listImages } from "../images/find-image";
import { ImageWidget } from "../images/image-widget";
import { getLinkParts } from "../links/find-link";
import {
  createLinkDecoration,
  createLinkIcon,
  PLAIN_LINK_TEXT,
} from "../links/link-decorations";
import {
  findCodeBlock,
  getChild,
  getChildren,
  isNode,
  type NodeName,
  type SyntaxNode,
} from "../syntax-tree";
import { CodeLanguageWidget } from "./code-language-menu";
import { COMMENT_START } from "./comment-widget";
import { createTableDecorations } from "./table-decorations";
import { TaskWidget } from "./task-widget";
import { getTaskState } from "./tasks";

// Draws the markdown as what it stands for. The text itself never changes, and as little as possible moves when the cursor
// goes through it: a mark is either always drawn as something of the same width (bullets, quotes, tasks), or it shows only around
// the word the cursor is in (bold and the like), or in the line the cursor is in (headings, code blocks).

const HIDDEN = Decoration.replace({});
const createLineDecoration = (className: string) =>
  Decoration.line({ class: className });
const createMark = (className: string) => Decoration.mark({ class: className });

const LINES = {
  quote: createLineDecoration("cm-quote"),
  rule: createLineDecoration("cm-rule"),
  editedRule: createLineDecoration("cm-edited-rule"),
  code: createLineDecoration("cm-code-line"),
  codeStart: createLineDecoration("cm-code-start"),
  codeEnd: createLineDecoration("cm-code-end"),
  footnote: createLineDecoration("cm-footnote-line"),
} as const;

const MARKS = {
  shown: createMark("cm-shown-mark"),
  bullet: createMark("cm-bullet"),
  quote: createMark("cm-quote-mark"),
  inlineCode: createMark("cm-inline-code"),
  highlight: createMark("cm-highlight"),
  comment: createMark("cm-comment"),
  footnote: createMark(FOOTNOTE_CLASS),
  openTask: createMark("cm-open-task"),
  doneTask: createMark("cm-done-task"),
} as const;

const HEADING = /^(?:ATX|Setext)Heading([1-6])$/;
const HEADING_LINES = HEADING_LEVELS.map((level) =>
  createLineDecoration(`cm-heading-${level}`),
);

export type Preview = {
  decorations: DecorationSet;
  atomicRanges: DecorationSet;
  // The marks of links, which stay hidden with the cursor beside them.
  linkMarks: DecorationSet;
  // Around all the others.
  tableCells: DecorationSet;
};

export function createPreview({
  view: { state, visibleRanges },
  selection,
}: {
  view: EditorView;
  selection: readonly SelectionRange[];
}): Preview {
  const { doc } = state;
  const decorations: Range<Decoration>[] = [];
  const atomicRanges: Range<Decoration>[] = [];
  const linkMarks: Range<Decoration>[] = [];
  const tableCells: Range<Decoration>[] = [];

  // Only a cursor shows marks. Selected text stays as it is, so making it bold moves nothing.
  const hasCursorIn = ({ from, to }: { from: number; to: number }) =>
    selection.some(
      (range) => range.empty && from <= range.head && range.head <= to,
    );

  const addMark = (mark: Decoration, from: number, to: number) => {
    if (from < to) decorations.push(mark.range(from, to));
  };

  // CodeMirror refuses to hide a line break from here, so what spans lines stays as it is written.
  const isOnOneLine = (from: number, to: number) => to <= doc.lineAt(from).to;

  const addHeading = (node: SyntaxNode, headingLine: Decoration) => {
    const line = doc.lineAt(node.from);
    for (let pos = line.from; pos <= node.to; pos = doc.lineAt(pos).to + 1)
      decorations.push(headingLine.range(doc.lineAt(pos).from));

    const mark = node.firstChild;
    if (!mark || !isNode(mark, "HeaderMark") || mark.from !== node.from) return;
    const spaces = /^[ \t]*/.exec(doc.sliceString(mark.to, line.to))?.[0] ?? "";
    addMark(
      hasCursorIn(line) ? MARKS.shown : HIDDEN,
      mark.from,
      mark.to + spaces.length,
    );
  };

  const addInlineFormat = (node: SyntaxNode) => {
    const { firstChild, lastChild } = node;
    if (!firstChild || !lastChild) return;
    const mark = hasCursorIn(node) ? MARKS.shown : HIDDEN;
    addMark(mark, firstChild.from, firstChild.to);
    addMark(mark, lastChild.from, lastChild.to);
  };

  const addLink = (node: SyntaxNode) => {
    const parts = getLinkParts(node);
    if (!parts) return;
    const { open, close, url } = parts;
    if (open.to === close.from || !isOnOneLine(close.from, node.to)) return;
    // Links to notes are drawn by `noteLinks`.
    if (isNoteLink(doc.sliceString(node.from, node.to))) return;

    const address = doc.sliceString(url.from, url.to);
    // The address is long, so it does not show for a cursor that passes by: only when the cursor or the selection is in it.
    const isAddressShown = selection.some(
      ({ from, to }) => close.from < from && to < node.to,
    );
    if (isAddressShown) {
      // The link is being edited: a click on its text puts the cursor there.
      addMark(PLAIN_LINK_TEXT, open.to, close.from);
      return;
    }
    addMark(createLinkDecoration(address), open.to, close.from);
    const icon = createLinkIcon(address);
    if (icon) decorations.push(icon.range(close.from));
    const hiddenRanges = [
      HIDDEN.range(open.from, open.to),
      HIDDEN.range(close.from, node.to),
    ];
    decorations.push(...hiddenRanges);
    linkMarks.push(...hiddenRanges);
    atomicRanges.push(...hiddenRanges);
  };

  // The cursor goes over it as one character, which is also how it is deleted.
  const addFootnoteLabel = (node: SyntaxNode) => {
    const { from, to } = getFootnoteLabel(node);
    addMark(MARKS.footnote, from, to);
    addMark(HIDDEN, node.from, from);
    addMark(HIDDEN, to, node.to);
    atomicRanges.push(HIDDEN.range(node.from, node.to));
  };

  const addFootnoteReference = (node: SyntaxNode) => {
    const { from, to } = getFootnoteLabel(node);
    const definitions = state.field(footnoteDefinitions);
    // Without a footnote it is only text, as on GitHub.
    if (
      findDefinition({ definitions, label: doc.sliceString(from, to) }) !==
      undefined
    )
      addFootnoteLabel(node);
  };

  const addComment = (node: SyntaxNode) => {
    // The languages of code blocks have comments of the same name.
    if (findCodeBlock({ state, range: node })) return;
    const { open, close } = getCommentMarks({ state, comment: node });
    const isShown = hasCursorIn({ from: open.from, to: close.to });
    addMark(MARKS.comment, open.from, close.to);
    addMark(isShown ? MARKS.shown : COMMENT_START, open.from, open.to);
    addMark(isShown ? MARKS.shown : HIDDEN, close.from, close.to);
  };

  // The text of an image shows only while the selection is in it, to edit the description. The image stays after its markdown, but
  // not after a tag, which is long and would wrap around it.
  const addImage = (image: ImageInText) => {
    if (!isOnOneLine(image.from, image.to)) return;
    const widget = new ImageWidget({
      ...parseImageAddress(image.address),
      description: image.description.text,
      isSelected: selection.some(
        ({ from, to }) => from <= image.from && image.to <= to,
      ),
      size: image,
    });
    const isTextShown = selection.some(
      ({ from, to }) => image.from < from && to < image.to,
    );
    if (isTextShown) {
      if (!image.isTag)
        decorations.push(
          Decoration.widget({ widget, side: 1 }).range(image.to),
        );
      return;
    }
    const drawn = Decoration.replace({ widget }).range(image.from, image.to);
    decorations.push(drawn);
    atomicRanges.push(drawn);
  };

  const addTask = (task: SyntaxNode) => {
    const marker = getChild(task, "TaskMarker");
    const listMark = getChild(task.parent, "ListMark");
    if (!marker || !listMark) return;
    const isBullet =
      isNode(task.parent?.parent, "BulletList") &&
      isOnOneLine(listMark.from, marker.to);
    const taskState = getTaskState(
      doc.sliceString(marker.from + 1, marker.to - 1),
    );
    const text = doc.sliceString(marker.to, doc.lineAt(marker.to).to).trim();
    const checkbox = Decoration.replace({
      widget: new TaskWidget({ task: taskState, label: text }),
      // With the space after it, so deleting it leaves plain text.
    }).range(isBullet ? listMark.from : marker.from, marker.to + 1);
    decorations.push(checkbox);
    atomicRanges.push(checkbox);
    addMark(
      taskState === "done" ? MARKS.doneTask : MARKS.openTask,
      marker.to + 1,
      task.to,
    );
  };

  for (const visibleRange of visibleRanges) {
    const addLines = (line: Decoration, node: SyntaxNode) => {
      const to = Math.min(node.to, visibleRange.to);
      let pos = Math.max(node.from, visibleRange.from);
      while (pos <= to) {
        const { from, to: lineTo } = doc.lineAt(pos);
        decorations.push(line.range(from));
        pos = lineTo + 1;
      }
    };

    const addCodeBlock = (node: SyntaxNode) => {
      // Still being typed: a box would take in all the text below it.
      if (!isBlockClosed(node)) return;
      addLines(LINES.code, node);
      const marks = getChildren(node, "CodeMark");
      const firstLine = doc.lineAt(node.from);
      decorations.push(LINES.codeStart.range(firstLine.from));
      decorations.push(LINES.codeEnd.range(doc.lineAt(node.to).from));
      for (const { from } of marks) {
        const line = doc.lineAt(from);
        if (!hasCursorIn(line)) addMark(HIDDEN, from, line.to);
      }

      if (firstLine.to < visibleRange.from) return;
      decorations.push(
        Decoration.widget({
          widget: new CodeLanguageWidget(getCodeTag(state, node)),
          side: 1,
        }).range(firstLine.to),
      );
    };

    const addTable = (table: SyntaxNode) => {
      const { lines, hiddenSpaces, cells } = createTableDecorations({
        state,
        table,
        visibleRange,
        cursors: selection.filter(({ empty }) => empty).map(({ head }) => head),
      });
      decorations.push(...lines, ...hiddenSpaces);
      atomicRanges.push(...hiddenSpaces);
      tableCells.push(...cells);
    };

    const drawNode: Record<string, ((node: SyntaxNode) => void) | undefined> = {
      StrongEmphasis: addInlineFormat,
      Emphasis: addInlineFormat,
      Strikethrough: addInlineFormat,
      InlineCode: (node) => {
        addMark(MARKS.inlineCode, node.from, node.to);
        addInlineFormat(node);
      },
      Highlight: (node) => {
        addMark(MARKS.highlight, node.from, node.to);
        addInlineFormat(node);
      },
      Comment: addComment,
      CommentBlock: addComment,
      FootnoteReference: addFootnoteReference,
      FootnoteDefinition: (node) => addLines(LINES.footnote, node),
      FootnoteLabel: addFootnoteLabel,
      Link: addLink,
      Task: addTask,
      ListMark: ({ from, to, parent: item }) => {
        if (isNode(item?.parent, "BulletList") && !getChild(item, "Task"))
          addMark(MARKS.bullet, from, to);
      },
      Blockquote: (node) => addLines(LINES.quote, node),
      QuoteMark: ({ from, to }) => addMark(MARKS.quote, from, to),
      HorizontalRule: ({ from }) => {
        const line = doc.lineAt(from);
        const rule = hasCursorIn(line) ? LINES.editedRule : LINES.rule;
        decorations.push(rule.range(line.from));
      },
      FencedCode: addCodeBlock,
      Table: addTable,
    } satisfies Partial<Record<NodeName, (node: SyntaxNode) => void>>;

    syntaxTree(state).iterate({
      ...visibleRange,
      enter: ({ name, node }) => {
        const level = HEADING.exec(name)?.[1];
        const headingLine = level && HEADING_LINES[Number(level) - 1];
        if (headingLine) addHeading(node, headingLine);
        else drawNode[name]?.(node);
      },
    });
    listImages({ state, range: visibleRange }).forEach(addImage);
  }

  return {
    decorations: Decoration.set(decorations, true),
    atomicRanges: Decoration.set(atomicRanges, true),
    linkMarks: Decoration.set(linkMarks, true),
    tableCells: Decoration.set(tableCells, true),
  };
}
