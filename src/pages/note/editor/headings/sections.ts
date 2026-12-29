import {
  codeFolding,
  foldedRanges,
  foldEffect,
  syntaxTree,
  unfoldEffect,
} from "@codemirror/language";
import {
  type Command,
  Decoration,
  type DecorationSet,
  EditorState,
  EditorView,
  type Extension,
  Facet,
  type StateEffect,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";
import { t } from "i18next";

import { EDITOR_KEYS } from "~/constants/keyboard";

import { createKeymap } from "../create-keymap";
import type { TextRange } from "../syntax-tree";
import { type Heading, listHeadings } from "./list-headings";

// Folds the sections of a note, on the folding of CodeMirror. What is folded is only in the state of the editor: the text never changes,
// and a note opens with all of it shown.

const listFolds = (state: EditorState) => {
  const folds: TextRange[] = [];
  foldedRanges(state).between(0, state.doc.length, (from, to) => {
    folds.push({ from, to });
  });
  return folds;
};

const isFolded = (folds: readonly TextRange[], { section }: Heading) =>
  folds.some(({ from }) => from === section.from);

const isInSection = ({ section }: Heading, pos: number) =>
  section.from < pos && pos <= section.to;

const fold = (view: EditorView, headings: readonly Heading[]) => {
  const { state } = view;
  // One that is folded already can have more text by now.
  const effects: StateEffect<TextRange>[] = listFolds(state)
    .filter(({ from }) => headings.some(({ section }) => section.from === from))
    .map((range) => unfoldEffect.of(range));
  for (const { section } of headings) effects.push(foldEffect.of(section));
  // A cursor in what gets hidden goes to the outermost heading that hides it.
  const hiding = headings.find((heading) =>
    state.selection.ranges.some(
      ({ anchor, head }) =>
        isInSection(heading, anchor) || isInSection(heading, head),
    ),
  );
  view.dispatch({
    effects,
    selection: hiding && { anchor: hiding.section.from },
  });
};

const unfold = (view: EditorView, folds: readonly TextRange[]) =>
  view.dispatch({ effects: folds.map((range) => unfoldEffect.of(range)) });

const toggleSection = (view: EditorView, pos: number) => {
  const { from } = view.state.doc.lineAt(pos);
  const heading = listHeadings(view.state).find((item) => item.from === from);
  if (!heading) return;
  const folds = listFolds(view.state).filter(
    (range) => range.from === heading.section.from,
  );
  if (folds.length > 0) unfold(view, folds);
  else fold(view, [heading]);
};

// The headings that are folded with all the others. Not the only one of the highest level: it is the title of the note, and
// would hide all of it.
const listCollapsible = (headings: readonly Heading[]) => {
  const topLevel = Math.min(...headings.map(({ level }) => level));
  const topHeadings = headings.filter(({ level }) => level === topLevel);
  const title =
    topHeadings.length === 1 && headings.length > 1 ? topHeadings[0] : null;
  return headings.filter((heading) => heading.isFoldable && heading !== title);
};

export const collapseAll: Command = (view) => {
  fold(view, listCollapsible(listHeadings(view.state)));
  return true;
};

export const expandAll: Command = (view) => {
  unfold(view, listFolds(view.state));
  return true;
};

// The section the cursor is in. When that is folded, the one around it.
const collapseSection: Command = (view) => {
  const { head } = view.state.selection.main;
  const folds = listFolds(view.state);
  const heading = listHeadings(view.state).findLast(
    (item) =>
      item.isFoldable &&
      item.from <= head &&
      head <= item.section.to &&
      !isFolded(folds, item),
  );
  if (heading) fold(view, [heading]);
  return true;
};

const expandSection: Command = (view) => {
  const { doc, selection } = view.state;
  const line = doc.lineAt(selection.main.head);
  unfold(
    view,
    listFolds(view.state).filter(
      ({ from, to }) => from <= line.to && line.from <= to,
    ),
  );
  return true;
};

// Also when it is in a folded section.
export function goToHeading(view: EditorView, { from, section }: Heading) {
  const folds = listFolds(view.state).filter(
    (range) => range.from <= section.from && section.from <= range.to,
  );
  view.dispatch({
    selection: { anchor: section.from },
    effects: [
      ...folds.map((range) => unfoldEffect.of(range)),
      EditorView.scrollIntoView(from, { y: "start" }),
    ],
  });
}

// Opens a folded section before a change to what it hides, or to what makes it one: the mark and the end of its heading. So nothing is
// written or deleted out of sight.
const unfoldChanged = EditorState.transactionExtender.of(
  ({ startState, changes }) => {
    if (changes.empty) return null;
    const { doc } = startState;
    const changedFolds = listFolds(startState).filter((range) => {
      const line = doc.lineAt(range.from);
      const markEnd = line.from + (/^\s*#*/.exec(line.text)?.[0].length ?? 0);
      let isChanged = false;
      changes.iterChanges((from, to, _newFrom, _newTo, inserted) => {
        const isInHeading = line.from <= to && from <= range.from;
        if (
          (range.from < to && from <= range.to) ||
          (isInHeading && (from < markEnd || inserted.lines > 1))
        )
          isChanged = true;
      });
      return isChanged;
    });
    return {
      effects: changedFolds.map(({ from, to }) =>
        // Effects are about the text after the change.
        unfoldEffect.of({
          from: changes.mapPos(from, 1),
          to: changes.mapPos(to, -1),
        }),
      ),
    };
  },
);

class SectionToggle extends WidgetType {
  readonly isFolded: boolean;

  constructor(isFolded: boolean) {
    super();
    this.isFolded = isFolded;
  }

  eq(other: SectionToggle) {
    return this.isFolded === other.isFolded;
  }

  toDOM(view: EditorView) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cm-section-toggle";
    // The keys for it work in the text, where Tab indents.
    button.tabIndex = -1;
    button.ariaExpanded = String(!this.isFolded);
    button.ariaLabel = t(this.isFolded ? "sectionExpand" : "sectionCollapse");
    // The text keeps the focus and its selection.
    button.onmousedown = (event) => event.preventDefault();
    button.onclick = () => toggleSection(view, view.posAtDOM(button));
    return button;
  }
}

const TOGGLES = {
  folded: Decoration.widget({ widget: new SectionToggle(true), side: -1 }),
  open: Decoration.widget({ widget: new SectionToggle(false), side: -1 }),
} as const;

const createHiddenSection = (
  _view: EditorView,
  onClick: (event: Event) => void,
  count: number,
) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cm-hidden-section";
  button.tabIndex = -1;
  button.textContent = t("sectionHiddenLines", { count });
  button.ariaLabel = t("sectionShowLines", { count });
  button.onmousedown = (event) => event.preventDefault();
  button.onclick = onClick;
  return button;
};

export type Outline = {
  view: EditorView;
  // Those with a text.
  headings: readonly Heading[];
  // The one whose section is at the top of the screen, if any.
  current: Heading | null;
  canCollapse: boolean;
  isCollapsed: boolean;
};

type OutlineListener = (outline: Outline | null) => void;

// Gets the outline of the text, for what shows it outside the editor.
export const outlineFacet = Facet.define<
  OutlineListener,
  OutlineListener | null
>({ combine: ([listener]) => listener ?? null });

// How far below the top a heading already counts as the current one.
const CURRENT_OFFSET = 8;

const findCurrent = ({
  view: { state },
  headings,
  top,
  isAtEnd,
}: Pick<Outline, "view" | "headings"> & { top: number; isAtEnd: boolean }) => {
  // The last headings never get to the top. There the one that was picked is the one with the cursor.
  const pos = isAtEnd ? Math.max(top, state.selection.main.head) : top;
  return headings.findLast(({ from }) => from <= pos) ?? null;
};

const isSameOutline = (one: Outline, other: Outline) =>
  one.headings === other.headings &&
  one.current === other.current &&
  one.canCollapse === other.canCollapse &&
  one.isCollapsed === other.isCollapsed;

const headingsPlugin = ViewPlugin.fromClass(
  class {
    view: EditorView;
    headings: readonly Heading[];
    headingsWithText: readonly Heading[];
    decorations: DecorationSet;
    outline: Outline | null = null;
    listeners = new AbortController();

    constructor(view: EditorView) {
      this.view = view;
      this.headings = listHeadings(view.state);
      this.headingsWithText = this.headings.filter(({ text }) => text);
      this.decorations = this.createToggles();
      view.scrollDOM.addEventListener("scroll", () => this.report(), {
        signal: this.listeners.signal,
        passive: true,
      });
      this.report();
    }

    update(update: ViewUpdate) {
      const { state, startState } = update;
      const isTextChanged =
        update.docChanged || syntaxTree(startState) !== syntaxTree(state);
      const areFoldsChanged = foldedRanges(startState) !== foldedRanges(state);
      if (isTextChanged) {
        this.headings = listHeadings(state);
        this.headingsWithText = this.headings.filter(({ text }) => text);
      }
      if (isTextChanged || areFoldsChanged)
        this.decorations = this.createToggles();
      if (
        isTextChanged ||
        areFoldsChanged ||
        update.selectionSet ||
        update.geometryChanged
      )
        this.report();
    }

    createToggles() {
      const folds = listFolds(this.view.state);
      return Decoration.set(
        this.headings
          .filter(({ isFoldable }) => isFoldable)
          .map((heading) =>
            TOGGLES[isFolded(folds, heading) ? "folded" : "open"].range(
              heading.from,
            ),
          ),
      );
    }

    // Once per frame, when the layout can be read.
    report() {
      this.view.requestMeasure({
        key: this,
        read: (view) => {
          const { scrollDOM } = view;
          // The toolbar is over the text there.
          const { paddingTop } = getComputedStyle(scrollDOM);
          const { top } = scrollDOM.getBoundingClientRect();
          const { scrollTop, clientHeight, scrollHeight } = scrollDOM;
          const height =
            top + parseFloat(paddingTop) - view.documentTop + CURRENT_OFFSET;
          return {
            top: view.lineBlockAtHeight(height).from,
            isAtEnd: scrollTop + clientHeight >= scrollHeight - 1,
          };
        },
        write: ({ top, isAtEnd }, view) => {
          const folds = listFolds(view.state);
          const collapsible = listCollapsible(this.headings);
          const headings = this.headingsWithText;
          const outline: Outline = {
            view,
            headings,
            current: findCurrent({ view, headings, top, isAtEnd }),
            canCollapse: collapsible.length > 0,
            isCollapsed: collapsible.every((item) => isFolded(folds, item)),
          };
          if (this.outline && isSameOutline(this.outline, outline)) return;
          this.outline = outline;
          view.state.facet(outlineFacet)?.(outline);
        },
      });
    }

    destroy() {
      this.listeners.abort();
      this.view.state.facet(outlineFacet)?.(null);
    }
  },
  { decorations: ({ decorations }) => decorations },
);

export const sections: Extension = [
  codeFolding({
    preparePlaceholder: ({ doc }, { from, to }) =>
      doc.lineAt(to).number - doc.lineAt(from).number,
    placeholderDOM: createHiddenSection,
  }),
  unfoldChanged,
  headingsPlugin,
  createKeymap([
    { key: EDITOR_KEYS.collapseSection, run: collapseSection },
    { key: EDITOR_KEYS.expandSection, run: expandSection },
    { key: EDITOR_KEYS.collapseAllSections, run: collapseAll },
    { key: EDITOR_KEYS.expandAllSections, run: expandAll },
  ]),
];
