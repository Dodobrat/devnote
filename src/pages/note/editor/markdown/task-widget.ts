import { EditorView, WidgetType } from "@uiw/react-codemirror";

import { TASK_MARKS, type TaskState } from "./tasks";

export class TaskWidget extends WidgetType {
  readonly task: TaskState;
  readonly label: string;

  constructor({ task, label }: Pick<TaskWidget, "task" | "label">) {
    super();
    this.task = task;
    this.label = label;
  }

  eq(other: TaskWidget) {
    return this.task === other.task && this.label === other.label;
  }

  toDOM(view: EditorView) {
    // The space after the checkbox is in the widget: the cursor of a task without a text is at the end of it.
    const wrapper = document.createElement("span");
    wrapper.className = "cm-task";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = this.task === "done";
    checkbox.indeterminate = this.task === "started";
    checkbox.ariaLabel = this.label;
    // In a preview the change would not be saved.
    checkbox.inert = !view.state.facet(EditorView.editable);
    wrapper.append(checkbox);
    // Keeps the focus and the cursor in the text.
    checkbox.onmousedown = (event) => event.preventDefault();
    checkbox.onclick = ({ shiftKey }) => {
      const from = view.posAtDOM(wrapper);
      const { to } = view.state.doc.lineAt(from);
      const mark = /\[[ xX-]\]/.exec(view.state.sliceDoc(from, to));
      if (!mark) return;
      const at = from + mark.index + 1;
      const clicked = shiftKey ? "started" : "done";
      view.dispatch({
        changes: {
          from: at,
          to: at + 1,
          insert: TASK_MARKS[this.task === clicked ? "open" : clicked],
        },
        userEvent: "input",
      });
    };
    return wrapper;
  }
}
