import type { Command, EditorState } from "@uiw/react-codemirror";

import { getTaskState, TASK_MARKS } from "../markdown/tasks";
import { findCodeBlock } from "../syntax-tree";
import { dispatchChanges } from "./text-edits";

export const HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type HeadingLevel = (typeof HEADING_LEVELS)[number];
type ListFormat = "bulletList" | "numberedList" | "taskList";
export type LineFormat = `heading${HeadingLevel}` | ListFormat;

// What a line starts with: its indentation and quote marks, then the mark of a heading or a list.
const LINE_START =
  /^((?:[ \t]*>)*[ \t]*)(?:(?<heading>#{1,6})(?:[ \t]+|$)|(?<task>[-*+][ \t]+\[[ xX-]\](?:[ \t]+|$))|(?<bullet>[-*+][ \t]+)|(?<number>\d+[.)][ \t]+))?/;
export const QUOTE_START = /^[ \t]*>[ \t]?/;

export function parseLineStart(text: string) {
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
    markFrom: match?.[1]?.length ?? 0,
    textFrom: match?.[0].length ?? 0,
  };
}

const getLineMark = (format: LineFormat, index: number) => {
  if (format === "bulletList") return "- ";
  if (format === "numberedList") return `${index + 1}. `;
  if (format === "taskList") return "- [ ] ";
  return `${"#".repeat(Number(format.at(-1)))} `;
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

// `null` makes the lines plain text.
export function setLineFormat(format: LineFormat | null): Command {
  return (view) => {
    const { state } = view;
    if (findCodeBlock({ state, range: state.selection.main })) return true;
    const lines = listLines(state).map((line) => ({
      line,
      start: parseLineStart(line.text),
    }));
    const isOn = lines.every(({ start }) => start.format === format);
    dispatchChanges({
      view,
      changes: lines.map(({ line, start }, index) => ({
        from: line.from + start.markFrom,
        to: line.from + start.textFrom,
        insert: format && !isOn ? getLineMark(format, index) : "",
      })),
    });
    return true;
  };
}

export const toggleQuote: Command = (view) => {
  const lines = listLines(view.state);
  const isOn = lines.every(({ text }) => QUOTE_START.test(text));
  dispatchChanges({
    view,
    changes: lines.map(({ from, text }) =>
      isOn
        ? { from, to: from + (QUOTE_START.exec(text)?.[0].length ?? 0) }
        : { from, insert: "> " },
    ),
  });
  return true;
};

export function toggleTasks(target: "started" | "done"): Command {
  return (view) => {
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
}
