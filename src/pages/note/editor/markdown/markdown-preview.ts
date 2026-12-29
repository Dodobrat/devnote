import { deleteCharBackward, deleteCharForward } from "@codemirror/commands";
import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  Decoration,
  EditorSelection,
  type EditorState,
  EditorView,
  type Extension,
  Prec,
  type SelectionRange,
  ViewPlugin,
  type ViewUpdate,
} from "@uiw/react-codemirror";

import { createKeymap } from "../create-keymap";
import { footnoteDefinitions } from "../footnotes/footnote-syntax";
import { taskBoards } from "../task-boards/task-boards";
import { createPreview, type Preview } from "./preview-decorations";

// A text that is only shown has no cursor.
const listShownSelection = (state: EditorState) =>
  state.facet(EditorView.editable) ? state.selection.ranges : [];

const previewPlugin = ViewPlugin.fromClass(
  class {
    preview: Preview;
    // The selection the marks are shown for. It waits while a mouse button is down: a mark that shows up under the pointer
    // would move the text, and a click would select some of it.
    selection: readonly SelectionRange[];
    isMouseDown = false;
    listeners = new AbortController();

    constructor(view: EditorView) {
      this.selection = listShownSelection(view.state);
      this.preview = createPreview({ view, selection: this.selection });

      const releaseMouse = () => {
        if (!this.isMouseDown) return;
        this.isMouseDown = false;
        view.dispatch({});
      };
      const { signal } = this.listeners;
      // A drag of the text and a context menu can end without a `mouseup`.
      for (const type of ["mouseup", "dragend", "contextmenu"] as const)
        window.addEventListener(type, releaseMouse, { signal });
    }

    update(update: ViewUpdate) {
      const { view, state, startState, changes } = update;
      const selection = this.isMouseDown
        ? this.selection.map((range) => range.map(changes))
        : listShownSelection(state);
      const isSelectionChanged =
        selection.length !== this.selection.length ||
        selection.some((range, index) => {
          const shown = this.selection[index];
          return !shown || !range.eq(shown);
        });
      this.selection = selection;
      if (
        isSelectionChanged ||
        !changes.empty ||
        update.viewportChanged ||
        syntaxTree(startState) !== syntaxTree(state)
      )
        this.preview = createPreview({ view, selection });
    }

    destroy() {
      this.listeners.abort();
    }
  },
  {
    decorations: ({ preview }) => preview.decorations,
    eventObservers: {
      mousedown() {
        this.isMouseDown = true;
      },
    },
    provide: (plugin) => [
      EditorView.atomicRanges.of(
        (view) => view.plugin(plugin)?.preview.atomicRanges ?? Decoration.none,
      ),
      EditorView.outerDecorations.of(
        (view) => view.plugin(plugin)?.preview.tableCells ?? Decoration.none,
      ),
    ],
  },
);

// Deletes the character the user sees beside the cursor, not a hidden mark of a link between the two.
const deleteOverLinkMarks =
  (direction: "backward" | "forward"): Command =>
  (view) => {
    const linkMarks = view.plugin(previewPlugin)?.preview.linkMarks;
    if (!linkMarks) return false;
    const isBackward = direction === "backward";
    let hasMoved = false;
    const ranges = view.state.selection.ranges.map((range) => {
      if (!range.empty) return range;
      let { head } = range;
      linkMarks.between(head, head, (from, to) => {
        if (head !== (isBackward ? to : from)) return;
        head = isBackward ? from : to;
        hasMoved = true;
      });
      return EditorSelection.cursor(head);
    });
    if (!hasMoved) return false;
    view.dispatch({
      selection: EditorSelection.create(ranges, view.state.selection.mainIndex),
    });
    return (isBackward ? deleteCharBackward : deleteCharForward)(view);
  };

// At the start of a heading: makes it plain text, instead of deleting only the space after its mark.
const deleteHeadingMark: Command = (view) => {
  const { state } = view;
  const { main, ranges } = state.selection;
  const line = state.doc.lineAt(main.head);
  const mark = /^#{1,6}[ \t]+/.exec(line.text)?.[0];
  if (!mark || !main.empty || ranges.length > 1) return false;
  if (main.head !== line.from + mark.length) return false;
  const heading = syntaxTree(state).resolveInner(line.from, 1);
  if (!/Header|Heading/.test(heading.name)) return false;
  view.dispatch({
    changes: { from: line.from, to: main.head },
    userEvent: "delete.backward",
  });
  return true;
};

const TASK_MARK_BEFORE_CURSOR =
  /^[ \t>]*(?:[-*+]|\d+[.)])[ \t]+\[[ xX]\][ \t]$/;

// After a checkbox: deletes only that. The command of the markdown language would put spaces in its place.
const deleteTaskMark: Command = (view) => {
  const { doc, selection } = view.state;
  const isAfterTaskMark = selection.ranges.every(({ empty, head }) => {
    const { from } = doc.lineAt(head);
    return empty && TASK_MARK_BEFORE_CURSOR.test(doc.sliceString(from, head));
  });
  return isAfterTaskMark && deleteCharBackward(view);
};

export const markdownPreview: Extension = [
  footnoteDefinitions,
  previewPlugin,
  taskBoards,
  Prec.highest(
    createKeymap([
      { key: "Backspace", run: deleteHeadingMark },
      { key: "Backspace", run: deleteTaskMark },
      { key: "Backspace", run: deleteOverLinkMarks("backward") },
      { key: "Delete", run: deleteOverLinkMarks("forward") },
    ]),
  ),
];
