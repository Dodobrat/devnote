import { useEffect, useEffectEvent, useRef } from "react";
import {
  Annotation,
  EditorState,
  EditorView,
  type Extension,
  Facet,
  Prec,
  Transaction,
} from "@uiw/react-codemirror";

import { createKeymap } from "../create-keymap";
import type { TaskItem } from "./find-task-lists";
import { createTextChange } from "./task-text-changes";

// What the editor of a card has of the editor around it: the note's links, images and completions.
export const taskEditorFacet = Facet.define<Extension, Extension>({
  combine: ([extensions]) => extensions ?? [],
});

const TASK_EDITOR_SELECTOR = "[data-task-editor]";

// Its keys and clicks are not those of the card it is in.
export const isInTaskEditor = (target: EventTarget | null) =>
  target instanceof Element && target.closest(TASK_EDITOR_SELECTOR) !== null;

export type TaskPoint = { x: number; y: number };

// The task whose text is edited, and what is shown in place of it.
export type TaskEditing = {
  markOffset: TaskItem["markOffset"];
  editor: React.ReactNode;
};

// The text of a task is one line.
const keepOnOneLine = EditorState.transactionFilter.of((transaction) => {
  const { docChanged, newDoc } = transaction;
  if (!docChanged || newDoc.lines === 1) return transaction;
  const changes = Array.from({ length: newDoc.lines - 1 }, (_, index) => {
    const { to } = newDoc.line(index + 1);
    return { from: to, to: to + 1, insert: " " };
  });
  return [transaction, { changes, sequential: true }];
});

// Marks what came from the note, which has it already.
const fromNote = Annotation.define<true>();

// An editor in place of the text of a task. The note has each change right away, so there is nothing to save, and undo is that of the
// note.
export function TaskTextEditor({
  label,
  extensions,
  clickedAt,
  readText,
  onChange,
  onEnter,
  onLeave,
}: {
  label: string;
  extensions: Extension;
  // Where the cursor goes. At the end without it.
  clickedAt: TaskPoint | null;
  // From the note as it is now: what React last rendered can be older than what was typed since.
  readText: () => string;
  onChange: (change: { text: string; userEvent: string }) => void;
  onEnter: () => void;
  // `focused` is what in the note has the focus now, or `null` after Escape.
  onLeave: (focused: Element | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const reportChange = useEffectEvent(onChange);
  const enter = useEffectEvent(onEnter);
  const leave = useEffectEvent(onLeave);

  const createEditor = useEffectEvent((container: HTMLElement) => {
    const runEnter = () => {
      enter();
      return true;
    };
    const runEscape = () => {
      leave(null);
      return true;
    };
    return new EditorView({
      parent: container,
      doc: readText(),
      extensions: [
        extensions,
        // Over the keys of the text, but after those of the completions.
        Prec.high(
          createKeymap([
            { key: "Enter", run: runEnter, shift: runEnter },
            { key: "Escape", run: runEscape },
          ]),
        ),
        keepOnOneLine,
        EditorView.contentAttributes.of({
          "aria-label": label,
          "aria-multiline": "false",
        }),
        EditorView.updateListener.of(({ docChanged, state, transactions }) => {
          if (!docChanged) return;
          if (transactions.some((change) => change.annotation(fromNote)))
            return;
          const typed = transactions.findLast((change) => change.docChanged);
          reportChange({
            text: state.doc.toString(),
            userEvent: typed?.annotation(Transaction.userEvent) ?? "input",
          });
        }),
        EditorView.domEventHandlers({
          // The toolbar, a menu or another window can have the focus for a while.
          blur({ relatedTarget }, view) {
            const note = container.closest(".cm-content");
            if (
              relatedTarget instanceof Element &&
              note?.contains(relatedTarget) &&
              !view.dom.contains(relatedTarget)
            )
              leave(relatedTarget);
          },
        }),
      ],
    });
  });

  const placeCursor = useEffectEvent((view: EditorView) => {
    const anchor =
      (clickedAt && view.posAtCoords(clickedAt)) ?? view.state.doc.length;
    view.dispatch({ selection: { anchor }, scrollIntoView: true });
  });

  useEffect(() => {
    if (!containerRef.current) return;
    const view = createEditor(containerRef.current);
    viewRef.current = view;
    placeCursor(view);
    view.focus();
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, []);

  // An undo changes the text in the note first.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const before = view.state.doc.toString();
    const after = readText();
    if (before === after) return;
    const changes = createTextChange({ from: 0, before, after });
    view.dispatch({
      changes,
      selection: { anchor: changes.from + changes.insert.length },
      annotations: fromNote.of(true),
    });
  });

  return (
    <div
      ref={containerRef}
      data-task-editor
      className="cm-task-editor min-w-0 cursor-text select-text"
    />
  );
}
