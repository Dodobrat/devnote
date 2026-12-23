import { snippet } from "@codemirror/autocomplete";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import {
  type ChangeSpec,
  type Command,
  EditorSelection,
  type EditorState,
  type EditorView,
  type Extension,
  keymap,
  Prec,
} from "@uiw/react-codemirror";

import { FORMATTING_KEYS } from "~/constants/keyboard";

import { findLink as findOpenableLink, getLinkParts } from "./hyperlinks";
import { getTaskState, TASK_MARKS } from "./tasks";

type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;
type TextRange = { from: number; to: number };

const INLINE_FORMATS = {
  bold: { node: "StrongEmphasis", mark: "**" },
  italic: { node: "Emphasis", mark: "*" },
  strikethrough: { node: "Strikethrough", mark: "~~" },
  inlineCode: { node: "InlineCode", mark: "`" },
} as const;
type InlineFormat = keyof typeof INLINE_FORMATS;

export const HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type HeadingLevel = (typeof HEADING_LEVELS)[number];
type ListFormat = "bulletList" | "numberedList" | "taskList";
type LineFormat = `heading${HeadingLevel}` | ListFormat;
export type Format = InlineFormat | LineFormat | "quote" | "codeBlock" | "link";

// What a line starts with: its indentation and quote marks, then the mark of a heading or a list.
const LINE_START =
  /^((?:[ \t]*>)*[ \t]*)(?:(?<heading>#{1,6})(?:[ \t]+|$)|(?<task>[-*+][ \t]+\[[ xX-]\](?:[ \t]+|$))|(?<bullet>[-*+][ \t]+)|(?<number>\d+[.)][ \t]+))?/;
const QUOTE_START = /^[ \t]*>[ \t]?/;

const parseLineStart = (text: string) => {
  const match = LINE_START.exec(text);
  const { heading, task, bullet, number } = match?.groups ?? {};
  const format: LineFormat | null = heading
    ? `heading${heading.length as HeadingLevel}` // One to six, by the expression.
    : task
      ? "taskList"
      : bullet
        ? "bulletList"
        : number
          ? "numberedList"
          : null;
  return {
    format,
    markFrom: match?.[1].length ?? 0,
    textFrom: match?.[0].length ?? 0,
  };
};

const getLineMark = (format: LineFormat, index: number) => {
  if (format === "bulletList") return "- ";
  if (format === "numberedList") return `${index + 1}. `;
  if (format === "taskList") return "- [ ] ";
  return `${"#".repeat(Number(format.at(-1)))} `;
};

// The nodes with this name around the range, or in it.
const listNodes = (
  state: EditorState,
  { from, to }: TextRange,
  names: readonly string[],
) => {
  const nodes: SyntaxNode[] = [];
  syntaxTree(state).iterate({
    from,
    to,
    enter: ({ name, node }) => {
      if (names.includes(name)) nodes.push(node);
    },
  });
  return nodes;
};

const isAround = (node: TextRange, { from, to }: TextRange) =>
  node.from <= from && to <= node.to;

const findNodeAround = (
  state: EditorState,
  range: TextRange,
  names: readonly string[],
) => listNodes(state, range, names).find((node) => isAround(node, range));

const findCodeBlock = (state: EditorState, range: TextRange) =>
  findNodeAround(state, range, ["FencedCode", "CodeBlock"]);

const findLink = (state: EditorState, range: TextRange) => {
  const link = findNodeAround(state, range, ["Link"]);
  return link?.getChild("URL") ? link : undefined;
};

const trimRange = (state: EditorState, { from, to }: TextRange): TextRange => {
  const text = state.sliceDoc(from, to);
  const start = from + text.length - text.trimStart().length;
  return { from: start, to: Math.max(start, from + text.trimEnd().length) };
};

// Marks do not reach over lines, and do not go around the mark of a heading or a list.
const splitInLines = (state: EditorState, { from, to }: TextRange) => {
  const parts: TextRange[] = [];
  for (let pos = from; pos <= to;) {
    const line = state.doc.lineAt(pos);
    const { textFrom } = parseLineStart(line.text);
    const part = trimRange(state, {
      from: Math.min(Math.max(from, line.from + textFrom), line.to),
      to: Math.min(to, line.to),
    });
    if (part.from < part.to) parts.push(part);
    pos = line.to + 1;
  }
  return parts;
};

const listLines = (state: EditorState) => {
  const lines = new Map(
    state.selection.ranges.flatMap(({ from, to }) => {
      const first = state.doc.lineAt(from).number;
      const last = state.doc.lineAt(to).number;
      return Array.from({ length: last - first + 1 }, (_, index) => {
        const line = state.doc.line(first + index);
        return [line.number, line] as const;
      });
    }),
  );
  const all = [...lines.values()];
  // The empty lines between paragraphs stay empty; one alone is where the user starts to write.
  return all.length > 1 ? all.filter(({ text }) => text.trim()) : all;
};

const dispatchChanges = (view: EditorView, specs: ChangeSpec) => {
  const changes = view.state.changes(specs);
  view.dispatch({
    changes,
    // After what is inserted at the cursor.
    selection: view.state.selection.map(changes, 1),
    scrollIntoView: true,
    userEvent: "input",
  });
};

const toggleInlineFormat =
  (format: InlineFormat): Command =>
  (view) => {
    const { state } = view;
    const { node: nodeName, mark } = INLINE_FORMATS[format];

    const removeMarks = (node: SyntaxNode) => [
      { from: node.from, to: node.from + mark.length },
      { from: node.to - mark.length, to: node.to },
    ];
    const addMarks = ({ from, to }: TextRange) =>
      // Not around marks alone: those of another format that starts or ends at the same place.
      /[^\s*_~`]/.test(state.sliceDoc(from, to))
        ? [
            { from, insert: mark },
            { from: to, insert: mark },
          ]
        : [];

    const update = state.changeByRange((range) => {
      if (findCodeBlock(state, range)) return { range };

      const nodeAtCursor =
        range.empty && findNodeAround(state, range, [nodeName]);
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
        const nodes = listNodes(state, part, [nodeName]);
        return {
          part,
          nodes,
          isOn: nodes.some((node) => isAround(node, part)),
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
                trimRange(state, {
                  from: node.from + mark.length,
                  to: Math.max(part.from, node.from + mark.length),
                }),
              ),
              ...addMarks(
                trimRange(state, {
                  from: Math.min(part.to, node.to - mark.length),
                  to: node.to - mark.length,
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

// `null` makes the lines plain text.
const setLineFormat =
  (format: LineFormat | null): Command =>
  (view) => {
    const { state } = view;
    if (findCodeBlock(state, state.selection.main)) return true;
    const lines = listLines(state).map((line) => ({
      line,
      start: parseLineStart(line.text),
    }));
    const isOn = lines.every(({ start }) => start.format === format);
    dispatchChanges(
      view,
      lines.map(({ line, start }, index) => ({
        from: line.from + start.markFrom,
        to: line.from + start.textFrom,
        insert: format && !isOn ? getLineMark(format, index) : "",
      })),
    );
    return true;
  };

const toggleQuote: Command = (view) => {
  const lines = listLines(view.state);
  const isOn = lines.every(({ text }) => QUOTE_START.test(text));
  dispatchChanges(
    view,
    lines.map(({ from, text }) =>
      isOn
        ? { from, to: from + (QUOTE_START.exec(text)?.[0].length ?? 0) }
        : { from, insert: "> " },
    ),
  );
  return true;
};

// The languages offered for a code block. A block can have any other: its tag is only text.
export const CODE_BLOCKS = [
  { tag: "js", language: "JavaScript" },
  { tag: "ts", language: "TypeScript" },
  { tag: "json", language: "JSON" },
  { tag: "yaml", language: "YAML" },
  { tag: "sql", language: "SQL" },
  { tag: "bash", language: "Bash" },
] as const satisfies readonly { tag: string; language: string }[];

const PARSE_TIMEOUT_MS = 1000;

const findFencedCode = (
  state: EditorState,
  range: TextRange = state.selection.main,
) => findNodeAround(state, range, ["FencedCode"]);

// Gives the code block around a range another language. Only the tag changes: what else is on its line stays.
export function setCodeLanguage({
  view,
  range,
  tag,
}: {
  view: EditorView;
  range?: TextRange;
  tag: string;
}) {
  const { state } = view;
  const from = findFencedCode(state, range)?.getChild("CodeMark")?.to;
  if (from === undefined) return false;
  const info = state.sliceDoc(from, state.doc.lineAt(from).to);
  const to = from + (/^\s*\S*/.exec(info)?.[0].length ?? 0);
  view.dispatch({ changes: { from, to, insert: tag }, userEvent: "input" });
  return true;
}

// The code in the block at a position, without the marks of a quote that the block is in.
export function getBlockCode(state: EditorState, pos: number) {
  // To the end of the text: the tree there is may stop in the middle of a long block.
  const tree =
    ensureSyntaxTree(state, state.doc.length, PARSE_TIMEOUT_MS) ??
    syntaxTree(state);
  let node: SyntaxNode | null = tree.resolveInner(pos, -1);
  while (node && !node.type.is("FencedCode")) node = node.parent;
  if (!node) return null;
  return node
    .getChildren("CodeText")
    .map(({ from, to }) => state.sliceDoc(from, to))
    .join("");
}

// Makes the selected lines a code block, or gives the block at the cursor another language. No tag is a plain block.
export function setCodeBlock(tag: string): Command {
  return (view) => {
    const { state } = view;
    const { doc, selection } = state;
    if (setCodeLanguage({ view, tag })) return true;
    const from = doc.lineAt(selection.main.from).from;
    const to = doc.lineAt(selection.main.to).to;
    const firstLine = `\`\`\`${tag}\n`;
    const changes = state.changes([
      { from, insert: firstLine },
      { from: to, insert: "\n```" },
    ]);
    view.dispatch({
      changes,
      selection: {
        anchor:
          changes.mapPos(selection.main.from, from === to ? -1 : 1) +
          (from === to ? firstLine.length : 0),
        head:
          changes.mapPos(selection.main.to, -1) +
          (from === to ? firstLine.length : 0),
      },
      scrollIntoView: true,
      userEvent: "input",
    });
    return true;
  };
}

// The code stays, as plain text.
export const removeCodeBlock: Command = (view) => {
  const { state } = view;
  const { doc } = state;
  const block = findFencedCode(state);
  if (!block) return false;
  const firstLine = doc.lineAt(block.from);
  const lastLine = doc.lineAt(block.to);
  const isClosed = block.getChildren("CodeMark").length > 1;
  dispatchChanges(view, [
    { from: block.from, to: Math.min(firstLine.to + 1, doc.length) },
    ...(isClosed && lastLine.number > firstLine.number + 1
      ? [{ from: lastLine.from - 1, to: lastLine.to }]
      : isClosed
        ? [{ from: lastLine.from, to: lastLine.to }]
        : []),
  ]);
  return true;
};

const LINK_ADDRESS = "url";

// Selects the address of the link around a range, which also shows it.
export function editLinkAddress({
  view,
  range,
}: {
  view: EditorView;
  range: TextRange;
}) {
  const { state } = view;
  const link = findLink(state, range);
  const pos = range.from;
  const url = link
    ? getLinkParts(link)?.url
    : // An address alone in the text.
      (findOpenableLink({ state, pos, side: 1 }) ??
      findOpenableLink({ state, pos, side: -1 }));
  if (!url) return false;
  view.dispatch({
    selection: { anchor: url.from, head: url.to },
    scrollIntoView: true,
  });
  return true;
}

// The address of the link at the cursor, or a new link.
const editLink: Command = (view) => {
  const { state } = view;
  const { main } = state.selection;
  if (findCodeBlock(state, main)) return true;
  // A selected address gets a text instead.
  if (
    (main.empty || findLink(state, main)) &&
    editLinkAddress({ view, range: main })
  )
    return true;
  const { from, to } = trimRange(
    state,
    main.empty ? (state.wordAt(main.head) ?? main) : main,
  );
  if (from === to) return insertSnippet("[#{text}](#{url})")(view);
  const urlFrom = to + "[](".length;
  view.dispatch({
    changes: [
      { from, insert: "[" },
      { from: to, insert: `](${LINK_ADDRESS})` },
    ],
    selection: { anchor: urlFrom, head: urlFrom + LINK_ADDRESS.length },
    scrollIntoView: true,
    userEvent: "input",
  });
  return true;
};

function insertSnippet(template: string): Command {
  return (view) => {
    const { from, to } = view.state.selection.main;
    snippet(template)(view, null, from, to);
    return true;
  };
}

// On lines of its own, with an empty one before it: a rule right under a text would make that text a heading.
const insertBlock =
  (template: string): Command =>
  (view) => {
    const { doc, selection } = view.state;
    const line = doc.lineAt(selection.main.to);
    const isLineEmpty = !line.text.trim();
    const hasTextAbove =
      line.number > 1 && doc.line(line.number - 1).text.trim();
    const before = isLineEmpty ? (hasTextAbove ? "\n" : "") : "\n\n";
    snippet(`${before}${template}`)(view, null, line.to, line.to);
    return true;
  };

const toggleTasks =
  (target: "started" | "done"): Command =>
  (view) => {
    const { state } = view;
    const tasks = listLines(state).flatMap(({ from, text }) => {
      const { format, textFrom } = parseLineStart(text);
      if (format !== "taskList") return [];
      const at = from + text.slice(0, textFrom).lastIndexOf("]") - 1;
      return [{ at, task: getTaskState(state.sliceDoc(at, at + 1)) }];
    });
    const isOn = tasks.every(({ task }) => task === target);
    view.dispatch({
      changes: tasks.map(({ at }) => ({
        from: at,
        to: at + 1,
        insert: TASK_MARKS[isOn ? "open" : target],
      })),
      userEvent: "input",
    });
    return true;
  };

type FormattingCommand = { key?: string; run: Command };

export const FORMATTING = {
  bold: { key: FORMATTING_KEYS.bold, run: toggleInlineFormat("bold") },
  italic: { key: FORMATTING_KEYS.italic, run: toggleInlineFormat("italic") },
  strikethrough: {
    key: FORMATTING_KEYS.strikethrough,
    run: toggleInlineFormat("strikethrough"),
  },
  inlineCode: {
    key: FORMATTING_KEYS.inlineCode,
    run: toggleInlineFormat("inlineCode"),
  },
  text: { key: FORMATTING_KEYS.text, run: setLineFormat(null) },
  heading1: { key: FORMATTING_KEYS.heading1, run: setLineFormat("heading1") },
  heading2: { key: FORMATTING_KEYS.heading2, run: setLineFormat("heading2") },
  heading3: { key: FORMATTING_KEYS.heading3, run: setLineFormat("heading3") },
  heading4: { key: FORMATTING_KEYS.heading4, run: setLineFormat("heading4") },
  heading5: { key: FORMATTING_KEYS.heading5, run: setLineFormat("heading5") },
  heading6: { key: FORMATTING_KEYS.heading6, run: setLineFormat("heading6") },
  numberedList: {
    key: FORMATTING_KEYS.numberedList,
    run: setLineFormat("numberedList"),
  },
  bulletList: {
    key: FORMATTING_KEYS.bulletList,
    run: setLineFormat("bulletList"),
  },
  taskList: { key: FORMATTING_KEYS.taskList, run: setLineFormat("taskList") },
  taskDone: { key: FORMATTING_KEYS.taskDone, run: toggleTasks("done") },
  taskStarted: {
    key: FORMATTING_KEYS.taskStarted,
    run: toggleTasks("started"),
  },
  link: { key: FORMATTING_KEYS.link, run: editLink },
  quote: { run: toggleQuote },
  horizontalRule: { run: insertBlock("---\n#{}") },
  table: {
    run: insertBlock(
      "| #{Header 1} | #{Header 2} |\n| --- | --- |\n| #{Cell 1} | #{Cell 2} |\n",
    ),
  },
} as const satisfies Record<string, FormattingCommand>;
export type FormattingAction = keyof typeof FORMATTING;

// Over CodeMirror's own keys. The app has some of these too (the sidebar, the command palette), so the event stops here.
export const formattingKeyBindings: Extension = Prec.high(
  keymap.of(
    Object.values<FormattingCommand>(FORMATTING).flatMap(({ key, run }) =>
      key ? [{ key, run, preventDefault: true, stopPropagation: true }] : [],
    ),
  ),
);

// The formats of the text at the cursor, or of all the selected text.
export function getActiveFormats(state: EditorState): Format[] {
  const { main } = state.selection;
  if (findCodeBlock(state, main)) return ["codeBlock"];

  const line = state.doc.lineAt(main.head);
  const { format } = parseLineStart(line.text);
  const inlineFormats = (Object.keys(INLINE_FORMATS) as InlineFormat[]).filter(
    (name) => findNodeAround(state, main, [INLINE_FORMATS[name].node]),
  );
  return [
    ...inlineFormats,
    ...(format ? [format] : []),
    ...(QUOTE_START.test(line.text) ? (["quote"] as const) : []),
    ...(findLink(state, main) ? (["link"] as const) : []),
  ];
}
