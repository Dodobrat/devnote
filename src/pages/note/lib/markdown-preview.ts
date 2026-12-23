import { deleteCharBackward, deleteCharForward } from "@codemirror/commands";
import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  Decoration,
  type DecorationSet,
  EditorSelection,
  type EditorState,
  EditorView,
  type Extension,
  keymap,
  Prec,
  type Range,
  type SelectionRange,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";

import { parseImageAddress } from "~/lib/notes/note-images";
import { isNoteLink } from "~/lib/notes/note-links";

import { CodeLanguageWidget } from "../components/code-language-menu";
import {
  createLinkDecoration,
  createLinkIcon,
  getLinkParts,
  PLAIN_LINK_TEXT,
} from "./hyperlinks";
import { ImageWidget } from "./note-images";
import { getTaskState, TASK_MARKS, type TaskState } from "./tasks";

type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;

// Draws the markdown as what it stands for. The text itself never changes, and as little as possible moves when the cursor
// goes through it: a mark is either always drawn as something of the same width (bullets, quotes, tasks), or it hangs in the
// margin (headings), or it shows only around the word the cursor is in (bold and the like). The marks of a code block are alone
// in their lines, so they show while the cursor is in that line.

const HIDDEN = Decoration.replace({});
const createLineDecoration = (className: string) =>
  Decoration.line({ class: className });
const createMark = (className: string) => Decoration.mark({ class: className });

const LINES = {
  quote: createLineDecoration("cm-quote"),
  rule: createLineDecoration("cm-rule"),
  code: createLineDecoration("cm-code-line"),
  codeStart: createLineDecoration("cm-code-start"),
  codeEnd: createLineDecoration("cm-code-end"),
} as const;

const MARKS = {
  shown: createMark("cm-shown-mark"),
  heading: createMark("cm-heading-mark"),
  bullet: createMark("cm-bullet"),
  quote: createMark("cm-quote-mark"),
  inlineCode: createMark("cm-inline-code"),
  openTask: createMark("cm-open-task"),
  doneTask: createMark("cm-done-task"),
} as const;

const HEADING = /^(?:ATX|Setext)Heading([1-6])$/;
const HEADING_LINES = [1, 2, 3, 4, 5, 6].map((level) =>
  createLineDecoration(`cm-heading-${level}`),
);

class TaskWidget extends WidgetType {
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

type Preview = {
  decorations: DecorationSet;
  atomicRanges: DecorationSet;
  // The marks of links, which stay hidden with the cursor beside them.
  linkMarks: DecorationSet;
};

const createPreview = (
  { state, visibleRanges }: EditorView,
  selection: readonly SelectionRange[],
): Preview => {
  const { doc } = state;
  const decorations: Range<Decoration>[] = [];
  const atomicRanges: Range<Decoration>[] = [];
  const linkMarks: Range<Decoration>[] = [];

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

  const addHeading = (node: SyntaxNode, level: number) => {
    const line = doc.lineAt(node.from);
    for (let pos = line.from; pos <= node.to; pos = doc.lineAt(pos).to + 1)
      decorations.push(HEADING_LINES[level - 1].range(doc.lineAt(pos).from));

    const mark = node.firstChild;
    if (!mark?.type.is("HeaderMark") || mark.from !== node.from) return;
    const spaces = /^[ \t]*/.exec(doc.sliceString(mark.to, line.to))?.[0] ?? "";
    addMark(
      hasCursorIn(line) ? MARKS.heading : HIDDEN,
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

  // The image is always drawn. Its markdown shows before it only while the selection is in it, to edit the description.
  const addImage = (node: SyntaxNode) => {
    const [open, close] = node.getChildren("LinkMark");
    const url = node.getChild("URL");
    if (!open || !close || !url || !isOnOneLine(node.from, node.to)) return;
    const widget = new ImageWidget({
      ...parseImageAddress(doc.sliceString(url.from, url.to)),
      description: doc.sliceString(open.to, close.from).replace(/\\(.)/g, "$1"),
      isSelected: selection.some(
        ({ from, to }) => from <= node.from && node.to <= to,
      ),
    });
    const isMarkdownShown = selection.some(
      ({ from, to }) => node.from < from && to < node.to,
    );
    if (isMarkdownShown) {
      decorations.push(Decoration.widget({ widget, side: 1 }).range(node.to));
      return;
    }
    const image = Decoration.replace({ widget }).range(node.from, node.to);
    decorations.push(image);
    atomicRanges.push(image);
  };

  const addTask = (task: SyntaxNode) => {
    const marker = task.getChild("TaskMarker");
    const listMark = task.parent?.getChild("ListMark");
    if (!marker || !listMark) return;
    const isBullet =
      task.parent?.parent?.type.is("BulletList") &&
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
      addLines(LINES.code, node);
      const marks = node.getChildren("CodeMark");
      const firstLine = doc.lineAt(node.from);
      decorations.push(LINES.codeStart.range(firstLine.from));
      // One without an end goes on to the end of the text.
      if (marks.length > 1)
        decorations.push(LINES.codeEnd.range(doc.lineAt(node.to).from));
      for (const { from } of marks) {
        const line = doc.lineAt(from);
        if (!hasCursorIn(line)) addMark(HIDDEN, from, line.to);
      }

      if (firstLine.to < visibleRange.from) return;
      const info = node.getChild("CodeInfo");
      const [tag] = info
        ? doc.sliceString(info.from, info.to).split(/\s/, 1)
        : [""];
      decorations.push(
        Decoration.widget({
          widget: new CodeLanguageWidget(tag),
          side: 1,
        }).range(firstLine.to),
      );
    };

    const drawNode: Record<string, (node: SyntaxNode) => void> = {
      StrongEmphasis: addInlineFormat,
      Emphasis: addInlineFormat,
      Strikethrough: addInlineFormat,
      InlineCode: (node) => {
        addMark(MARKS.inlineCode, node.from, node.to);
        addInlineFormat(node);
      },
      Link: addLink,
      Image: addImage,
      Task: addTask,
      ListMark: ({ from, to, parent: item }) => {
        if (item?.parent?.type.is("BulletList") && !item.getChild("Task"))
          addMark(MARKS.bullet, from, to);
      },
      Blockquote: (node) => addLines(LINES.quote, node),
      QuoteMark: ({ from, to }) => addMark(MARKS.quote, from, to),
      HorizontalRule: ({ from }) => {
        const line = doc.lineAt(from);
        if (!hasCursorIn(line)) decorations.push(LINES.rule.range(line.from));
      },
      FencedCode: addCodeBlock,
    };

    syntaxTree(state).iterate({
      ...visibleRange,
      enter: ({ name, node }) => {
        const heading = HEADING.exec(name);
        if (heading) addHeading(node, Number(heading[1]));
        else drawNode[name]?.(node);
      },
    });
  }

  return {
    decorations: Decoration.set(decorations, true),
    atomicRanges: Decoration.set(atomicRanges, true),
    linkMarks: Decoration.set(linkMarks, true),
  };
};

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
      this.preview = createPreview(view, this.selection);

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
        selection.some((range, index) => !range.eq(this.selection[index]));
      this.selection = selection;
      if (
        isSelectionChanged ||
        !changes.empty ||
        update.viewportChanged ||
        syntaxTree(startState) !== syntaxTree(state)
      )
        this.preview = createPreview(view, selection);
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
    provide: (plugin) =>
      EditorView.atomicRanges.of(
        (view) => view.plugin(plugin)?.preview.atomicRanges ?? Decoration.none,
      ),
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
  previewPlugin,
  Prec.highest(
    keymap.of([
      { key: "Backspace", run: deleteHeadingMark },
      { key: "Backspace", run: deleteTaskMark },
      { key: "Backspace", run: deleteOverLinkMarks("backward") },
      { key: "Delete", run: deleteOverLinkMarks("forward") },
    ]),
  ),
];
