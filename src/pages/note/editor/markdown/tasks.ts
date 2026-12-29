import { insertNewlineContinueMarkup } from "@codemirror/lang-markdown";
import { type Command, type Extension, Prec } from "@uiw/react-codemirror";

import { createKeymap } from "../create-keymap";
import { isNode, type MarkdownExtension } from "../syntax-tree";

// What is in the brackets of a task. GFM has no started tasks: other apps show the `[-]` of one as plain text.
export const TASK_MARKS = { open: " ", started: "-", done: "x" } as const;
export type TaskState = keyof typeof TASK_MARKS;

const TASK_START = /^\[[ xX-]\][ \t]/;

export function getTaskState(mark: string): TaskState {
  if (mark === TASK_MARKS.open) return "open";
  return mark === TASK_MARKS.started ? "started" : "done";
}

// Takes the place of the parser of GFM tasks, by its name, to also read the started ones.
export const taskParser: MarkdownExtension = {
  parseBlock: [
    {
      name: "TaskList",
      leaf: (context, { content }) =>
        TASK_START.test(content) &&
        isNode({ type: context.parentType() }, "ListItem")
          ? {
              nextLine: () => false,
              finish: (context, leaf) => {
                const { start, content } = leaf;
                const textFrom = "[ ]".length;
                context.addLeafElement(
                  leaf,
                  context.elt("Task", start, start + content.length, [
                    context.elt("TaskMarker", start, start + textFrom),
                    ...context.parser.parseInline(
                      content.slice(textFrom),
                      start + textFrom,
                    ),
                  ]),
                );
                return true;
              },
            }
          : null,
    },
  ],
};

const STARTED_TASK = /^[ \t>]*[-*+][ \t]+\[-\][ \t]/;
const EMPTY_BULLET = /^[ \t>]*[-*+][ \t]+$/;

// CodeMirror goes on with a task after a task, but to it a started one is a bullet.
const continueStartedTask: Command = (view) => {
  const { doc, selection } = view.state;
  if (!STARTED_TASK.test(doc.lineAt(selection.main.head).text)) return false;
  if (!insertNewlineContinueMarkup(view)) return false;
  const { head } = view.state.selection.main;
  const line = view.state.doc.lineAt(head);
  if (EMPTY_BULLET.test(line.text.slice(0, head - line.from)))
    view.dispatch(view.state.replaceSelection("[ ] "), { userEvent: "input" });
  return true;
};

export const startedTasks: Extension = Prec.highest(
  createKeymap([{ key: "Enter", run: continueStartedTask }]),
);
