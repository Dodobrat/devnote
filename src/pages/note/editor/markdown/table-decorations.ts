import {
  Decoration,
  type EditorState,
  type Range,
} from "@uiw/react-codemirror";

import {
  getChild,
  getChildren,
  isNode,
  type SyntaxNode,
  type TextRange,
} from "../syntax-tree";

// Draws a table as a browser would, and keeps it plain text: each line is a grid, and all of them have the same columns, worked out
// from the text of the whole table. The columns of a real one would change with the rows that CodeMirror has in the page.
// The pipes have columns of their own, between those of the cells, and the first column is for what is before the table: the mark
// of a quote, or the indent of a list.

type Row = {
  from: number;
  // Where the row starts, after what is before the table in its line.
  start: number;
  to: number;
  pipes: number[];
  // From pipe to pipe, with the spaces.
  cells: TextRange[];
  hasFirstPipe: boolean;
};

const HIDDEN = Decoration.replace({});
const PREFIX = Decoration.mark({ class: "cm-table-prefix" });
// Cells that the header has no column for.
const EXTRA_CELLS = Decoration.mark({ class: "cm-table-extra" });

// What does not show in a cell: the address of a link, and the marks of formats, footnotes and comments.
const HIDDEN_MARKDOWN = /(?<=\])\([^)]*\)|==|\[\^|<!--|-->|[*~`[\]]/g;

const parseRow = ({
  state: { doc },
  node,
}: {
  state: EditorState;
  node: SyntaxNode;
}): Row => {
  const { from, to } = doc.lineAt(node.from);
  const start = node.from;
  const text = doc.sliceString(start, to);
  // The line below the header is one node, without its pipes.
  const pipes = isNode(node, "TableDelimiter")
    ? [...text.matchAll(/\|/g)].map(({ index }) => start + index)
    : getChildren(node, "TableDelimiter").map((pipe) => pipe.from);

  const hasFirstPipe = pipes[0] === start;
  const cells: TextRange[] = [];
  let cellStart = start;
  for (const pipe of pipes) {
    if (pipe > start) cells.push({ from: cellStart, to: pipe });
    cellStart = pipe + 1;
  }
  if (doc.sliceString(cellStart, to).trim())
    cells.push({ from: cellStart, to });
  return { from, start, to, pipes, cells, hasFirstPipe };
};

const getAlignment = (separator: string) => {
  if (!separator.endsWith(":")) return "left";
  return separator.startsWith(":") ? "center" : "right";
};

// As wide as the table, shared by how much text the columns have. None is narrower than its longest word, while there is room.
const createGridColumns = ({
  texts,
  prefixLength,
}: {
  texts: string[][];
  prefixLength: number;
}) => {
  const pipeCount = texts.length + 1;
  const equalWidth = `(100% - ${prefixLength + pipeCount}ch) / ${texts.length}`;
  const columns = texts.map((column) => {
    const getLongest = (parts: string[]) =>
      parts.reduce((longest, { length }) => Math.max(longest, length), 1);
    // With a space on each side.
    const wordLength = getLongest(column.flatMap((text) => text.split(/\s+/)));
    const textLength = getLongest(column);
    return `minmax(min(${wordLength + 2}ch, ${equalWidth}), ${textLength + 2}fr)`;
  });
  return `${prefixLength}ch 1ch ${columns.join(" 1ch ")} 1ch`;
};

export function createTableDecorations({
  state,
  table,
  visibleRange,
  cursors,
}: {
  state: EditorState;
  table: SyntaxNode;
  visibleRange: TextRange;
  cursors: readonly number[];
}) {
  const { doc } = state;
  const lines: Range<Decoration>[] = [];
  const hiddenSpaces: Range<Decoration>[] = [];
  // These go around every other decoration, so each is one element in the grid.
  const cells: Range<Decoration>[] = [];

  const headerNode = getChild(table, "TableHeader");
  const separatorNode = getChild(table, "TableDelimiter");
  if (!headerNode || !separatorNode) return { lines, hiddenSpaces, cells };

  const header = parseRow({ state, node: headerNode });
  const separator = parseRow({ state, node: separatorNode });
  const rows = getChildren(table, "TableRow").map((node) =>
    parseRow({ state, node }),
  );
  const allRows = [header, separator, ...rows];

  const getText = ({ from, to }: TextRange) => doc.sliceString(from, to).trim();
  const columnCount = separator.cells.length;
  const gridColumns = createGridColumns({
    texts: separator.cells.map((_, column) =>
      [header, ...rows].map(({ cells }) =>
        cells[column]
          ? getText(cells[column]).replace(HIDDEN_MARKDOWN, "")
          : "",
      ),
    ),
    prefixLength: Math.max(...allRows.map(({ from, start }) => start - from)),
  });
  const alignments = separator.cells.map((cell) => getAlignment(getText(cell)));

  const addCell = (mark: Decoration, { from, to }: TextRange) => {
    if (from < to) cells.push(mark.range(from, to));
  };

  // Up to the cursor they show, as they may be the ones being typed.
  const hideSpaces = ({ from, to }: TextRange) => {
    const start = Math.max(
      from,
      ...cursors.filter((cursor) => from < cursor && cursor < to),
    );
    if (start < to) hiddenSpaces.push(HIDDEN.range(start, to));
  };

  // Many editors align the columns of the text with spaces. Here they would move the text of a cell, or wrap. One stays on each side.
  const hideExtraSpaces = ({ from, to }: TextRange) => {
    const text = doc.sliceString(from, to);
    const textStart = text.trim() ? from + text.search(/\S/) : from;
    const textEnd = from + text.trimEnd().length;
    hideSpaces({ from, to: textStart - 1 });
    hideSpaces({ from: textEnd + 1, to });
  };

  for (const row of allRows) {
    if (row.to < visibleRange.from || row.from > visibleRange.to) continue;
    const isSeparator = row === separator;
    const isDrawnAsLine =
      isSeparator &&
      !cursors.some((cursor) => row.from <= cursor && cursor <= row.to);
    lines.push(
      Decoration.line({
        class: [
          "cm-table-row",
          isSeparator && "cm-table-separator",
          isDrawnAsLine && "cm-table-line",
        ]
          .filter(Boolean)
          .join(" "),
        attributes: { style: `grid-template-columns: ${gridColumns}` },
      }).range(row.from),
    );

    addCell(PREFIX, { from: row.from, to: row.start });
    row.cells.slice(0, columnCount).forEach((cell, column) => {
      const mark = Decoration.mark({
        class: /^\s/.test(doc.sliceString(cell.from, cell.to))
          ? "cm-table-cell cm-table-cell-spaced"
          : "cm-table-cell",
        // Around the spaces hidden at its ends too: beside it, they would be elements of their own in the grid.
        inclusive: true,
        attributes: {
          style: `grid-column: ${2 * column + 3}; text-align: ${alignments[column]}`,
        },
      });
      addCell(mark, cell);
      if (!isSeparator) hideExtraSpaces(cell);
    });

    const textEnd =
      row.from + doc.sliceString(row.from, row.to).trimEnd().length;
    row.pipes.forEach((pipe, index) => {
      const column = row.hasFirstPipe ? index : index + 1;
      if (column > columnCount) return;
      const mark = Decoration.mark({
        class: "cm-table-pipe",
        attributes: { style: `grid-column: ${2 * column + 2}` },
      });
      // With the spaces after the last one, which are in no cell.
      addCell(mark, {
        from: pipe,
        to: pipe + 1 === textEnd ? row.to : pipe + 1,
      });
    });

    const extraCell = row.cells[columnCount];
    if (extraCell) addCell(EXTRA_CELLS, { from: extraCell.from, to: row.to });
  }

  return { lines, hiddenSpaces, cells };
}
