// Turns what another app or a web page puts on the clipboard into the markdown that the editor writes itself.

import type { InlineFormat } from "../formatting/inline-formats";
import { TASK_MARKS } from "../markdown/tasks";
import {
  createCodeMark,
  encodeAddress,
  escapeLineStart,
  escapeText,
  prefixNextLines,
  type Run,
  type TextStyle,
  writeRuns,
} from "./write-markdown";

// A `line` is a paragraph without room around it, as each line is in a mail.
type Block = { kind: "paragraph" | "line" | "list" | "other"; text: string };

const HEADINGS = "h1, h2, h3, h4, h5, h6";
const LISTS = "ul, ol, menu";
const BLOCKS = `${HEADINGS}, ${LISTS}, address, article, aside, blockquote, dd, details, dialog, div, dl, dt, fieldset, figcaption, figure, footer, form, header, hr, li, main, nav, p, pre, search, section, summary, table`;
const CODE = "code, kbd, samp, tt";
const FORMAT_TAGS = [
  ["bold", "b, strong"],
  ["italic", "i, em"],
  ["strikethrough", "s, del, strike"],
  ["highlight", "mark"],
  ["inlineCode", CODE],
] as const satisfies readonly (readonly [InlineFormat, string])[];
// A heading can be a button that opens what is below it. Any other button only does something on its page.
const SKIPPED = `script, style, title, template, noscript, svg, select, textarea, input, iframe, object, audio, video, canvas, [hidden], [aria-hidden="true"], button:not(:is(${HEADINGS}, summary) button)`;

// Google Docs writes its formats as styles, all of them in an element with this id. From a web page the styles of the whole text
// come along, so there they say nothing.
const GOOGLE_DOCS = '[id^="docs-internal-guid"]';
const FORMATTED = `a[href], ${FORMAT_TAGS.map(([, tags]) => tags).join(", ")}, ${HEADINGS}, ${LISTS}, blockquote, hr, img, pre, table, ${GOOGLE_DOCS}`;

const WEB_ADDRESS = /^(?:https?:\/\/|mailto:)/i;
const LANGUAGE_CLASS = /(?:^|\s)(?:language|lang|highlight-source)-([\w+#-]+)/;

const isBlock = (element: Element) =>
  element.matches(BLOCKS) || element.querySelector(BLOCKS) !== null;

const readStyle = (element: Element, style: TextStyle): TextStyle => {
  // Colors and the like in the code.
  if (style.formats.has("inlineCode")) return style;
  const address = element.matches("a")
    ? (element.getAttribute("href")?.trim() ?? "")
    : "";
  const formats = new Set(style.formats);
  for (const [name, tags] of FORMAT_TAGS)
    if (element.matches(tags)) formats.add(name);

  if (element instanceof HTMLElement && element.closest(GOOGLE_DOCS)) {
    const { fontWeight, fontStyle, textDecoration } = element.style;
    const styles = [
      ["bold", fontWeight, /^(?:bold|[6-9]00)$/],
      ["italic", fontStyle, /italic/],
      ["strikethrough", textDecoration, /line-through/],
    ] as const satisfies readonly (readonly [InlineFormat, string, RegExp])[];
    for (const [name, value, isOn] of styles)
      if (isOn.test(value)) formats.add(name);
      else if (value) formats.delete(name);
  }
  // These are bold by themselves.
  if (element.closest(`${HEADINGS}, th`)) formats.delete("bold");
  return { href: WEB_ADDRESS.test(address) ? address : style.href, formats };
};

const writeImage = (image: Element) => {
  const address = image.getAttribute("src") ?? "";
  // One that is all in its address would be stored again with every autosave.
  if (!/^https?:\/\//i.test(address)) return "";
  const description = (image.getAttribute("alt") ?? "")
    .replace(/\s+/g, " ")
    .replace(/[\\[\]]/g, "\\$&");
  return `![${description}](${encodeAddress(address)})`;
};

const addRuns = (node: Node, style: TextStyle, runs: Run[]) => {
  if (node instanceof Text) {
    const isAfterSpace = /(?:^|\s)$/.test(runs.at(-1)?.text ?? "");
    const words = node.data.replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ");
    const text = isAfterSpace ? words.trimStart() : words;
    if (text) runs.push({ ...style, text: escapeText(text, style) });
    return;
  }
  if (!(node instanceof Element) || node.matches(SKIPPED)) return;
  if (node.matches("br")) {
    runs.push({ ...style, text: "\n" });
    return;
  }
  if (node.matches("img")) {
    const text = writeImage(node);
    if (text) runs.push({ href: style.href, formats: new Set(), text });
    return;
  }
  const innerStyle = readStyle(node, style);
  for (const child of node.childNodes) addRuns(child, innerStyle, runs);
};

const joinBlocks = (
  blocks: readonly Block[],
  { isInItem = false }: { isInItem?: boolean } = {},
) =>
  blocks
    .map(({ kind, text }, index) => {
      const before = blocks[index - 1];
      if (!before) return text;
      const isTight =
        (kind === "line" && before.kind === "line") ||
        (kind === "list" && isInItem) ||
        // An empty line is the room between two blocks.
        !text ||
        !before.text;
      return (isTight ? "\n" : "\n\n") + text;
    })
    .join("")
    .trim();

const joinInOneLine = (blocks: readonly Block[]) =>
  joinBlocks(blocks).replace(/\s*\n\s*/g, " ");

const readCode = (node: Node): string => {
  if (node instanceof Text) return node.data;
  if (!(node instanceof Element) || node.matches(SKIPPED)) return "";
  if (node.matches("br")) return "\n";
  const code = Array.from(node.childNodes, readCode).join("");
  // Some pages have an element for each line.
  return node.matches("div, p, li") && !code.endsWith("\n")
    ? `${code}\n`
    : code;
};

const writeCodeBlock = (pre: Element) => {
  const code = readCode(pre)
    .replace(/\r\n?/g, "\n")
    .replaceAll("\u00a0", " ")
    .replace(/^\n+|\s+$/g, "");
  const classes = [pre, pre.querySelector("code"), pre.parentElement]
    .map((element) => element?.className ?? "")
    .join(" ");
  const language =
    LANGUAGE_CLASS.exec(classes)?.[1] ?? pre.getAttribute("data-language");
  const mark = createCodeMark(code, 3);
  return code && `${mark}${language ?? ""}\n${code}\n${mark}`;
};

const getTaskMark = (item: Element) => {
  // Google Docs has it on the item itself.
  const checkbox = item.matches('[role="checkbox"]')
    ? item
    : item.querySelector('input[type="checkbox"]');
  // Not that of a nested item.
  if (checkbox?.closest("li") !== item) return "";
  const isDone = checkbox.matches('[checked], [aria-checked="true"]');
  return `[${isDone ? TASK_MARKS.done : TASK_MARKS.open}] `;
};

const writeList = (list: Element, style: TextStyle) => {
  const items: { mark: string; taskMark: string; blocks: Block[] }[] = [];
  let number = Number(list.getAttribute("start") ?? 1);
  for (const child of list.children) {
    const blocks = readBlock(child, style);
    const lastItem = items.at(-1);
    // Some apps put a nested list after its item, instead of in it.
    if (lastItem && child.matches(LISTS)) {
      lastItem.blocks.push(...blocks);
      continue;
    }
    const taskMark = getTaskMark(child);
    if (blocks.length === 0 && !taskMark) continue;
    const mark = list.matches("ol") ? `${number++}. ` : "- ";
    items.push({ mark, taskMark, blocks });
  }
  return items
    .map(({ mark, taskMark, blocks }) => {
      const indent = " ".repeat(mark.length);
      const text = joinBlocks(blocks, { isInItem: true });
      return mark + taskMark + prefixNextLines(text, indent);
    })
    .join("\n");
};

// A cell over several rows or columns is not there in markdown: its other places are empty.
const readRows = (table: HTMLTableElement, style: TextStyle) => {
  const rows = Array.from(table.rows, (): string[] => []);
  for (const [rowIndex, { cells }] of Array.from(table.rows).entries()) {
    let column = 0;
    for (const cell of cells) {
      // Taken by a cell of a row above.
      while (rows[rowIndex]?.[column] !== undefined) column++;
      // Zero is all the rows below it.
      const coveredRows = rows.slice(
        rowIndex,
        rowIndex + (cell.rowSpan || rows.length),
      );
      for (const row of coveredRows)
        for (let offset = 0; offset < cell.colSpan; offset++)
          row[column + offset] = "";
      const text = joinInOneLine(readBlock(cell, style));
      const [firstRow] = coveredRows;
      if (firstRow) firstRow[column] = text.replaceAll("|", "\\|");
      column += cell.colSpan;
    }
  }
  return rows.filter((row) => row.some(Boolean));
};

const writeRow = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;

const readTable = (table: HTMLTableElement, style: TextStyle): Block[] => {
  const cells = Array.from(table.rows).flatMap((row) => [...row.cells]);
  // Only there to place what is in it.
  const isLayout =
    cells.length === 1 ||
    table.querySelector(`table, pre, ${HEADINGS}`) !== null;
  if (isLayout) return cells.flatMap((cell) => readBlock(cell, style));
  const rows = readRows(table, style);
  const width = Math.max(0, ...rows.map((row) => row.length));
  if (width === 0) return [];
  const [header, ...others] = rows.map((row) =>
    writeRow(Array.from({ length: width }, (_, index) => row[index] ?? "")),
  );
  const separator = writeRow(Array.from({ length: width }, () => "---"));
  const caption = table.caption ? readBlock(table.caption, style) : [];
  return [
    ...caption,
    ...createBlock([header, separator, ...others].join("\n")),
  ];
};

const createBlock = (text: string, kind: Block["kind"] = "other"): Block[] =>
  text ? [{ kind, text }] : [];

function readBlock(element: Element, style: TextStyle): Block[] {
  if (element.matches(SKIPPED)) return [];
  if (element.matches("hr")) return createBlock("---");
  if (element.matches("pre")) return createBlock(writeCodeBlock(element));
  if (element.matches(LISTS))
    return createBlock(writeList(element, style), "list");
  if (element instanceof HTMLTableElement) return readTable(element, style);

  const blocks = readBlocks(element, readStyle(element, style));
  if (element.matches(HEADINGS)) {
    const text = joinInOneLine(blocks);
    const level = Number(element.localName.slice(1));
    return createBlock(text && `${"#".repeat(level)} ${text}`);
  }
  if (element.matches("blockquote")) {
    const text = joinBlocks(blocks);
    return createBlock(text && `> ${prefixNextLines(text, "> ")}`);
  }
  return blocks;
}

function readBlocks(parent: Element, style: TextStyle): Block[] {
  const blocks: Block[] = [];
  let runs: Run[] = [];
  const kind = parent.matches("div") ? "line" : "paragraph";

  const endParagraph = () => {
    const text = writeRuns(runs)
      .replace(/[^\S\n]*\n[^\S\n]*/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .split("\n")
      .map(escapeLineStart)
      .join("\n");
    const isEmptyLine =
      kind === "line" &&
      blocks.length === 0 &&
      // Only a line break, or a space that does not collapse.
      (runs.length > 0 || parent.textContent.includes("\u00a0"));
    if (text || isEmptyLine) blocks.push({ kind, text });
    runs = [];
  };

  for (const child of parent.childNodes) {
    if (child instanceof Element && isBlock(child)) {
      if (runs.some(({ text }) => text.trim())) endParagraph();
      runs = [];
      blocks.push(...readBlock(child, style));
    } else addRuns(child, style, runs);
  }
  endParagraph();
  return blocks;
}

// `null` when the text has no format to keep, or is only code: that is better pasted as it is.
export function convertHtmlToMarkdown(html: string) {
  // A document of its own: nothing in it is loaded or run.
  const { body } = new DOMParser().parseFromString(html, "text/html");
  if (!body.querySelector(FORMATTED)) return null;
  const text = body.textContent.trim();
  const isOnlyCode = Array.from(body.querySelectorAll(`pre, ${CODE}`)).some(
    (code) => code.textContent.trim() === text,
  );
  if (isOnlyCode) return null;

  const blocks = readBlocks(body, { href: "", formats: new Set() });
  const markdown = joinBlocks(blocks);
  if (!markdown) return null;
  const isInline =
    !markdown.includes("\n") &&
    blocks.every(({ kind }) => kind === "paragraph" || kind === "line");
  return { markdown, isInline };
}
