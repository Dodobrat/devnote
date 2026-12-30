// Turns what another app or a web page puts on the clipboard into the markdown that the editor writes itself.

// How a piece of text looks. `href` is the address of the link it is in.
type Format = {
  href?: string;
  isStrong?: boolean;
  isEmphasis?: boolean;
  isStruck?: boolean;
  isHighlighted?: boolean;
  isCode?: boolean;
};
type Run = Format & { text: string };

// A `line` is a paragraph without room around it, as each line is in a mail.
type Block = { kind: "paragraph" | "line" | "list" | "other"; text: string };

const HEADINGS = "h1, h2, h3, h4, h5, h6";
const LISTS = "ul, ol, menu";
const BLOCKS = `${HEADINGS}, ${LISTS}, address, article, aside, blockquote, dd, details, dialog, div, dl, dt, fieldset, figcaption, figure, footer, form, header, hr, li, main, nav, p, pre, search, section, summary, table`;
const CODE = "code, kbd, samp, tt";
// A heading can be a button that opens what is below it. Any other button only does something on its page.
const SKIPPED = `script, style, title, template, noscript, svg, select, textarea, input, iframe, object, audio, video, canvas, [hidden], [aria-hidden="true"], button:not(:is(${HEADINGS}, summary) button)`;

// Google Docs writes its formats as styles, all of them in an element with this id. From a web page the styles of the whole text
// come along, so there they say nothing.
const GOOGLE_DOCS = '[id^="docs-internal-guid"]';
const FORMATTED = `a[href], b, strong, i, em, s, del, strike, mark, ${CODE}, ${HEADINGS}, ${LISTS}, blockquote, hr, img, pre, table, ${GOOGLE_DOCS}`;

const WEB_ADDRESS = /^(?:https?:\/\/|mailto:)/i;
const LANGUAGE_CLASS = /(?:^|\s)(?:language|lang|highlight-source)-([\w+#-]+)/;

const isBlock = (element: Element) =>
  element.matches(BLOCKS) || element.querySelector(BLOCKS) !== null;

const prefixLines = (text: string, prefix: string) =>
  text.replace(/^(?=.)/gm, prefix);

// Only what would be read as markdown: the editor shows the backslash.
const escapeText = (text: string, { href }: Format) => {
  const escaped = text
    .replace(/\\(?=[!-/:-@[-`{-~])/g, "\\\\")
    .replace(
      /\*|`|~~|==|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu,
      (mark, offset: number) => {
        const isAlone =
          /(?:^|\s)$/.test(text.slice(0, offset)) &&
          /^(?:\s|$)/.test(text.slice(offset + mark.length));
        const hasPartner = text.split(mark).length > 2;
        return hasPartner && !isAlone ? `\\${mark}` : mark;
      },
    )
    .replace(/<(?=[a-z/!?][^<]*>)/gi, "\\<")
    .replace(/&(?=#?\w+;)/g, "\\&");
  return href
    ? escaped.replace(/[[\]]/g, "\\$&")
    : escaped.replace(/\[(?=\^|[^\]]*\][[(])/g, "\\[");
};

const escapeLineStart = (line: string) =>
  line.replace(/^(?=#{1,6}\s|>|(?:-{3,}|={3,})\s*$)/, "\\");

const encodeAddress = (address: string) =>
  address
    .trim()
    .replace(
      /[\s()<>]/g,
      (character) =>
        `%${character.charCodeAt(0).toString(16).padStart(2, "0").toUpperCase()}`,
    );

const wrapInCode = (text: string) => {
  const longestMark = Math.max(
    0,
    ...Array.from(text.matchAll(/`+/g), ([mark]) => mark.length),
  );
  const mark = "`".repeat(longestMark + 1);
  const space = /^`|`$/.test(text) ? " " : "";
  return mark + space + text + space + mark;
};

const wrapInLink = (text: string, href: string) => {
  const address = encodeAddress(href);
  return text.replace(/\\(.)/g, "$1") === href.trim()
    ? address
    : `[${text}](${address})`;
};

// From the outside in.
const WRAPPERS = [
  ["href", wrapInLink],
  ["isStrong", (text) => `**${text}**`],
  ["isEmphasis", (text) => `*${text}*`],
  ["isStruck", (text) => `~~${text}~~`],
  ["isHighlighted", (text) => `==${text}==`],
  ["isCode", wrapInCode],
] as const satisfies readonly [
  keyof Format,
  (text: string, href: string) => string,
][];

// Marks go around the words, on each line: with a space or a line break inside them they would be text.
const wrapLines = (text: string, wrap: (words: string) => string) =>
  text.replace(/\S(?:.*\S)?/g, wrap);

const writeRuns = (
  runs: readonly Run[],
  [wrapper, ...others]: readonly (typeof WRAPPERS)[number][] = WRAPPERS,
): string => {
  if (!wrapper) return runs.map(({ text }) => text).join("");
  const [name, wrap] = wrapper;
  const groups: Run[][] = [];
  for (const run of runs) {
    const group = groups.at(-1);
    if (group && group[0]?.[name] === run[name]) group.push(run);
    else groups.push([run]);
  }
  return groups
    .map((group) => {
      const value = group[0]?.[name];
      const text = writeRuns(group, others);
      return value
        ? wrapLines(text, (words) => wrap(words, String(value)))
        : text;
    })
    .join("");
};

const readFormat = (element: Element, format: Format): Format => {
  if (format.isCode) return format;
  const next = { ...format };
  const href = element.matches("a") && element.getAttribute("href")?.trim();
  if (href && WEB_ADDRESS.test(href)) next.href = href;
  if (element.matches("b, strong")) next.isStrong = true;
  if (element.matches("i, em")) next.isEmphasis = true;
  if (element.matches("s, del, strike")) next.isStruck = true;
  if (element.matches("mark")) next.isHighlighted = true;
  if (element.matches(CODE)) next.isCode = true;
  if (element instanceof HTMLElement && element.closest(GOOGLE_DOCS)) {
    const { fontWeight, fontStyle, textDecoration } = element.style;
    if (fontWeight) next.isStrong = /^(?:bold|[6-9]00)$/.test(fontWeight);
    if (fontStyle) next.isEmphasis = /italic/.test(fontStyle);
    if (textDecoration) next.isStruck = /line-through/.test(textDecoration);
  }
  // These are bold by themselves.
  if (element.closest(`${HEADINGS}, th`)) next.isStrong = false;
  return next;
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

const addRuns = (node: Node, format: Format, runs: Run[]) => {
  if (node instanceof Text) {
    const isAfterSpace = /(?:^|\s)$/.test(runs.at(-1)?.text ?? "");
    const words = node.data.replace(/[\u200b\ufeff]/g, "").replace(/\s+/g, " ");
    const text = isAfterSpace ? words.trimStart() : words;
    if (text)
      runs.push({
        ...format,
        text: format.isCode ? text : escapeText(text, format),
      });
    return;
  }
  if (!(node instanceof Element) || node.matches(SKIPPED)) return;
  if (node.matches("br")) {
    runs.push({ ...format, text: "\n" });
    return;
  }
  if (node.matches("img")) {
    const text = writeImage(node);
    if (text) runs.push({ ...format, isCode: false, text });
    return;
  }
  const innerFormat = readFormat(node, format);
  for (const child of node.childNodes) addRuns(child, innerFormat, runs);
};

const joinBlocks = (blocks: readonly Block[], isInItem = false) =>
  blocks
    .map(({ kind, text }, index) => {
      const before = blocks[index - 1];
      if (!before) return text;
      const isTight =
        (kind === "line" && before.kind === "line") ||
        (isInItem && kind === "list");
      return (isTight ? "\n" : "\n\n") + text;
    })
    .join("")
    .trimEnd();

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
  let mark = "```";
  while (code.includes(mark)) mark += "`";
  return code && `${mark}${language ?? ""}\n${code}\n${mark}`;
};

const getTaskMark = (item: Element) => {
  const checkbox = item.querySelector('input[type="checkbox"]');
  const isOwn = checkbox?.closest("li") === item;
  // Google Docs has it on the item itself.
  if (!isOwn && !item.matches('[role="checkbox"]')) return "";
  const isDone =
    (isOwn && checkbox?.hasAttribute("checked")) ||
    item.matches('[aria-checked="true"]');
  return isDone ? "[x] " : "[ ] ";
};

const writeList = (list: Element, format: Format) => {
  const items: { mark: string; blocks: Block[] }[] = [];
  let number = Number(list.getAttribute("start") ?? 1);
  for (const child of list.children) {
    const isNestedList = child.matches(LISTS);
    const lastItem = items.at(-1);
    // Some apps put a nested list after its item, instead of in it.
    if (isNestedList && lastItem) {
      lastItem.blocks.push(...readBlock(child, format));
      continue;
    }
    const mark = list.matches("ol") ? `${number++}. ` : "- ";
    const blocks = isNestedList
      ? readBlock(child, format)
      : readBlocks(child, readFormat(child, format));
    const taskMark = getTaskMark(child);
    if (blocks.length > 0 || taskMark)
      items.push({ mark: mark + taskMark, blocks });
  }
  return items
    .map(({ mark, blocks }) => {
      const indent = " ".repeat(mark.search(/\s/) + 1);
      const text = prefixLines(joinBlocks(blocks, true), indent);
      return mark + text.slice(indent.length);
    })
    .join("\n");
};

// A table has no cells over several rows or columns in markdown: the others of such a cell are empty.
const readRows = (table: HTMLTableElement, format: Format) => {
  const rows: string[][] = Array.from(table.rows, () => []);
  Array.from(table.rows).forEach((row, rowIndex) => {
    let column = 0;
    for (const cell of row.cells) {
      while (rows[rowIndex]?.[column] !== undefined) column++;
      const text = joinInOneLine(
        readBlocks(cell, readFormat(cell, format)),
      ).replaceAll("|", "\\|");
      for (let down = 0; down < cell.rowSpan; down++)
        for (let right = 0; right < cell.colSpan; right++) {
          const cells = rows[rowIndex + down];
          if (cells) cells[column + right] = down + right === 0 ? text : "";
        }
      column += cell.colSpan;
    }
  });
  return rows.filter((row) => row.some(Boolean));
};

const readTable = (table: HTMLTableElement, format: Format): Block[] => {
  const cells = Array.from(table.rows).flatMap((row) => [...row.cells]);
  // Only there to place what is in it.
  const isLayout =
    cells.length === 1 ||
    table.querySelector(`table, pre, ${HEADINGS}`) !== null;
  if (isLayout)
    return cells.flatMap((cell) => readBlocks(cell, readFormat(cell, format)));
  const rows = readRows(table, format);
  const width = Math.max(0, ...rows.map((row) => row.length));
  if (width === 0) return [];
  const [header, ...others] = rows.map(
    (row) =>
      `| ${Array.from({ length: width }, (_, index) => row[index] ?? "").join(" | ")} |`,
  );
  const separator = `|${" --- |".repeat(width)}`;
  const caption = table.caption ? readBlocks(table.caption, format) : [];
  return [
    ...caption,
    { kind: "other", text: [header, separator, ...others].join("\n") },
  ];
};

function readBlock(element: Element, format: Format): Block[] {
  if (element.matches(SKIPPED)) return [];
  const createBlock = (text: string, kind: Block["kind"] = "other") =>
    text ? [{ kind, text }] : [];

  if (element.matches("hr")) return createBlock("---");
  if (element.matches("pre")) return createBlock(writeCodeBlock(element));
  if (element.matches(LISTS))
    return createBlock(writeList(element, format), "list");
  if (element instanceof HTMLTableElement) return readTable(element, format);

  const blocks = readBlocks(element, readFormat(element, format));
  if (element.matches(HEADINGS)) {
    const text = joinInOneLine(blocks);
    const level = Number(element.localName.slice(1));
    return createBlock(text && `${"#".repeat(level)} ${text}`);
  }
  if (element.matches("blockquote"))
    return createBlock(joinBlocks(blocks).replace(/^(.?)/gm, quoteLine));
  return blocks;
}

const quoteLine = (start: string) => (start ? `> ${start}` : ">");

function readBlocks(parent: Element, format: Format): Block[] {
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
    // An empty line between two others.
    const isEmptyLine = kind === "line" && runs.length > 0;
    if (text || isEmptyLine) blocks.push({ kind, text });
    runs = [];
  };

  for (const child of parent.childNodes) {
    if (child instanceof Element && isBlock(child)) {
      if (runs.some(({ text }) => text.trim())) endParagraph();
      runs = [];
      blocks.push(...readBlock(child, format));
    } else addRuns(child, format, runs);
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
  const isOnlyCode = Array.from(
    body.querySelectorAll(`pre, ${CODE}`),
    (code) => code.textContent.trim() === text,
  ).some(Boolean);
  if (text && isOnlyCode) return null;

  const blocks = readBlocks(body, {});
  const markdown = joinBlocks(blocks).replace(/^\n+/, "");
  if (!markdown) return null;
  const isInline =
    !markdown.includes("\n") &&
    blocks.every(({ kind }) => kind === "paragraph" || kind === "line");
  return { markdown, isInline };
}
