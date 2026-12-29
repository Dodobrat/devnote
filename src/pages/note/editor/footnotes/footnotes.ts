import {
  type Command,
  type EditorState,
  EditorView,
  type Extension,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";

import { createKeymap } from "../create-keymap";
import {
  findCodeBlock,
  findNodeAround,
  getChild,
  getChildren,
  isNode,
  listNodes,
  parseWholeText,
  type SyntaxNode,
} from "../syntax-tree";
import {
  findDefinition,
  footnoteDefinitions,
  isDefinition,
  isSameLabel,
} from "./footnote-syntax";

export const FOOTNOTE_CLASS = "cm-footnote";

// The label of a reference, or the one a definition starts with, is between its marks.
export function getFootnoteLabel(node: SyntaxNode) {
  const [open, close] = getChildren(node, "FootnoteMark");
  return { from: open?.to ?? node.from, to: close?.from ?? node.to };
}

// The reference that is at a position, or beside it.
export function findFootnoteReference(state: EditorState, pos: number) {
  const reference = listNodes({
    state,
    range: { from: pos, to: pos },
    names: ["FootnoteReference"],
  }).at(0);
  if (!reference) return null;
  const { from, to } = getFootnoteLabel(reference);
  return {
    from: reference.from,
    to: reference.to,
    textFrom: findDefinition({
      definitions: state.field(footnoteDefinitions),
      label: state.sliceDoc(from, to),
    }),
  };
}

const goTo = (view: EditorView, pos: number) => {
  view.dispatch({
    selection: { anchor: pos },
    effects: EditorView.scrollIntoView(pos, { y: "center" }),
    userEvent: "select",
  });
  return true;
};

export const goToFootnote = (view: EditorView, label: string) => {
  const textFrom = findDefinition({
    definitions: view.state.field(footnoteDefinitions),
    label,
  });
  return textFrom !== undefined && goTo(view, textFrom);
};

// From a reference to its footnote, and from anywhere in a footnote to the first reference to it.
const followFootnote = (view: EditorView, pos: number) => {
  const { state } = view;
  const textFrom = findFootnoteReference(state, pos)?.textFrom;
  if (textFrom !== undefined) return goTo(view, textFrom);

  const label = getChild(
    findNodeAround({
      state,
      range: { from: pos, to: pos },
      names: ["FootnoteDefinition"],
    }),
    "FootnoteLabel",
  );
  if (!label) return false;
  const getLabelText = (node: SyntaxNode) => {
    const { from, to } = getFootnoteLabel(node);
    return state.sliceDoc(from, to);
  };
  let referenceEnd: number | undefined;
  parseWholeText(state).iterate({
    enter: ({ node }) => {
      if (
        referenceEnd === undefined &&
        isNode(node, "FootnoteReference") &&
        isSameLabel(getLabelText(node), getLabelText(label))
      )
        referenceEnd = node.to;
    },
  });
  return referenceEnd !== undefined && goTo(view, referenceEnd);
};

// A reference after the word at the cursor, or after the selected text, and its footnote at the end of the note, with the cursor
// in it.
export const insertFootnote: Command = (view) => {
  const { state } = view;
  const { main } = state.selection;
  if (findCodeBlock({ state, range: main })) return true;

  const text = state.doc.toString();
  const numbers = [...text.matchAll(/\[\^(\d+)\]/g)].map(([, number]) =>
    Number(number),
  );
  const mark = `[^${Math.max(0, ...numbers) + 1}]`;
  const pos =
    findFootnoteReference(state, main.to)?.to ??
    (main.empty ? state.wordAt(main.head)?.to : undefined) ??
    main.to;

  const textEnd = Math.max(pos, text.trimEnd().length);
  const isAfterDefinition =
    textEnd > pos && isDefinition(state.doc.lineAt(textEnd).text);
  // Below the footnotes there are, or after an empty line.
  const missingLineBreaks =
    (isAfterDefinition ? 1 : 2) - (text.slice(textEnd).split("\n").length - 1);
  const definition = `${"\n".repeat(Math.max(0, missingLineBreaks))}${mark}: `;
  view.dispatch({
    changes: [
      { from: pos, insert: mark },
      { from: text.length, insert: definition },
    ],
    selection: { anchor: text.length + mark.length + definition.length },
    scrollIntoView: true,
    userEvent: "input",
  });
  return true;
};

export const footnotes: Extension = [
  EditorView.domEventHandlers({
    click: ({ target }, view) => {
      const element =
        target instanceof Element && target.closest(`.${FOOTNOTE_CLASS}`);
      // Not at the end of a drag that selected text.
      if (!element || !view.state.selection.main.empty) return false;
      return followFootnote(view, view.posAtDOM(element));
    },
  }),
  createKeymap([
    {
      key: EDITOR_KEYS.openAtCursor,
      run: (view) => followFootnote(view, view.state.selection.main.head),
    },
  ]),
];
