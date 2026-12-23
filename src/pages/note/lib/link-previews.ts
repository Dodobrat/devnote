import {
  EditorView,
  type Extension,
  hoverTooltip,
  type Tooltip,
  type TooltipView,
} from "@uiw/react-codemirror";

import { getNoteId } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

import { EDITOR_THEMES } from "./editor-themes";
import { findLink, hyperlinks } from "./hyperlinks";
import { markdownLanguageSupport } from "./markdown-language";
import { markdownPreview } from "./markdown-preview";
import { noteImagesFacet } from "./note-images";
import { noteLinks, noteLinksFacet } from "./note-links";

// As long as the tooltips of the app wait.
const HOVER_TIME_MS = 500;

// Below the whole link. By default a preview is below its start, over the rest of a link that wraps.
const getLinkCoords = (view: EditorView, from: number, to: number) => {
  const start = view.domAtPos(from);
  const end = view.domAtPos(to);
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range.getBoundingClientRect();
};

const createAddressPreview = (address: string) => {
  const dom = document.createElement("div");
  dom.className = "cm-address-preview";
  dom.textContent = address;
  return { dom };
};

// An editor of its own, so the note looks as it does when it is open.
const createNotePreview = (note: Note, { state }: EditorView) => {
  const dom = document.createElement("div");
  dom.className = "cm-note-preview";
  const content = document.createElement("div");
  // Only to look at: a task checked here would not be saved. What is around it still scrolls.
  content.inert = true;
  dom.append(content);

  const links = state.facet(noteLinksFacet);
  const images = state.facet(noteImagesFacet);
  const preview = new EditorView({
    parent: content,
    doc: note.note,
    extensions: [
      EditorView.editable.of(false),
      EDITOR_THEMES[state.facet(EditorView.darkTheme) ? "dark" : "light"],
      markdownLanguageSupport,
      markdownPreview,
      hyperlinks,
      noteLinks,
      // The paths of its links start from its own folder.
      links ? noteLinksFacet.of({ ...links, folderId: note.folderId }) : [],
      images ? noteImagesFacet.of(images) : [],
    ],
  });
  return {
    dom,
    mount: () => preview.requestMeasure(),
    destroy: () => preview.destroy(),
  };
};

// A linked note is shown as it is. Of a web page only the address is: a browser does not let an app read another site, and
// most sites do not allow to be shown in a frame.
export const linkPreviews: Extension = hoverTooltip(
  (view, pos, side): Tooltip | null | Promise<Tooltip | null> => {
    const { state } = view;
    const link = findLink({ state, pos, side });
    if (!link) return null;
    const { from, to, address } = link;
    const createTooltip = (
      createPreview: (view: EditorView) => TooltipView,
    ): Tooltip => ({
      pos: from,
      end: to,
      create: (view) => ({
        ...createPreview(view),
        getCoords: () => getLinkCoords(view, from, to),
      }),
    });

    const noteId = getNoteId(address);
    if (noteId) {
      const noteLinks = state.facet(noteLinksFacet);
      if (!noteLinks) return null;
      // A note that cannot be read has no preview. Opening it shows the error.
      return noteLinks
        .loadNote(noteId)
        .catch(() => null)
        .then((note) =>
          note?.note.trim()
            ? createTooltip((view) => createNotePreview(note, view))
            : null,
        );
    }

    const isAddressInText = state.sliceDoc(from, to) === address;
    return isAddressInText
      ? null
      : createTooltip(() => createAddressPreview(address));
  },
  { hoverTime: HOVER_TIME_MS, hideOnChange: true },
);
