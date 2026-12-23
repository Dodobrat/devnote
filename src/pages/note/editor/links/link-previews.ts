import {
  closeHoverTooltips,
  EditorView,
  type Extension,
  hoverTooltip,
  type Tooltip,
  type TooltipView,
} from "@uiw/react-codemirror";
import { t } from "i18next";

import { FORMATTING_KEYS } from "~/constants/keyboard";
import { getShortcutLabel } from "~/lib/keyboard";
import { getNoteId, isNoteLink } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

import { EDITOR_THEMES } from "../editor-themes";
import { editLinkAddress } from "../formatting/edit-link";
import { noteImagesFacet } from "../images/note-images";
import { markdownLanguageSupport } from "../markdown/markdown-language";
import { markdownPreview } from "../markdown/markdown-preview";
import { findLink } from "./find-link";
import { hyperlinks } from "./hyperlinks";
import { noteLinks, noteLinksFacet } from "./note-links";

// As long as the tooltips of the app wait.
export const HOVER_TIME_MS = 500;

// CodeMirror takes the pointer to be on a preview from this far outside it. Any closer to its link, and the preview would stay open
// over the bottom of the other links in the line.
const PREVIEW_OFFSET = { x: 0, y: 4 } as const;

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

// An editor of its own, so the text looks as it does in a note that is open.
export function createTextPreview({
  view: { state },
  text,
  folderId,
}: {
  view: EditorView;
  text: string;
  // Where the paths of its links start, when that is not the folder of the open note.
  folderId?: string;
}) {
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
    doc: text,
    extensions: [
      EditorView.editable.of(false),
      EDITOR_THEMES[state.facet(EditorView.darkTheme) ? "dark" : "light"],
      markdownLanguageSupport,
      markdownPreview,
      hyperlinks,
      noteLinks,
      links
        ? noteLinksFacet.of({ ...links, folderId: folderId ?? links.folderId })
        : [],
      images ? noteImagesFacet.of(images) : [],
    ],
  });
  return {
    dom,
    mount: () => preview.requestMeasure(),
    destroy: () => preview.destroy(),
  };
}

const createNotePreview = ({ note: text, folderId }: Note, view: EditorView) =>
  createTextPreview({ view, text, folderId });

const createEditButton = (view: EditorView, from: number, to: number) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cm-link-edit";
  button.textContent = t("linkEdit");
  button.title = getShortcutLabel(FORMATTING_KEYS.link);
  button.onclick = () => {
    editLinkAddress({ view, range: { from, to } });
    view.dispatch({ effects: closeHoverTooltips });
    view.focus();
  };
  return button;
};

// A linked note is shown as it is. Of a web page only the address is: a browser does not let an app read another site, and
// most sites do not allow to be shown in a frame.
export const linkPreviews: Extension = hoverTooltip(
  (view, pos, side): Tooltip | null | Promise<Tooltip | null> => {
    const { state } = view;
    // The icon after an address alone in the text is at its end, and CodeMirror asks for what comes after it.
    const link =
      findLink({ state, pos, side }) ?? findLink({ state, pos, side: -1 });
    if (!link) return null;
    const { from, to, address } = link;
    // A link to a note by its title is not edited, only deleted.
    const canEdit = !isNoteLink(state.sliceDoc(from, to));
    const createTooltip = (
      createPreview: (view: EditorView) => TooltipView,
    ): Tooltip => ({
      pos: from,
      end: to,
      create: (view) => {
        const preview = createPreview(view);
        const dom = document.createElement("div");
        dom.className = "cm-link-preview";
        dom.append(preview.dom);
        if (canEdit) dom.append(createEditButton(view, from, to));
        return {
          ...preview,
          dom,
          offset: PREVIEW_OFFSET,
          getCoords: () => getLinkCoords(view, from, to),
        };
      },
    });
    const addressPreview = canEdit
      ? createTooltip(() => createAddressPreview(address))
      : null;

    const noteId = getNoteId(address);
    if (noteId) {
      const noteLinks = state.facet(noteLinksFacet);
      if (!noteLinks) return null;
      // A note that is empty or cannot be read has no preview. Opening it shows the error.
      return noteLinks
        .loadNote(noteId)
        .catch(() => null)
        .then((note) => {
          if (note?.isLocked)
            return createTooltip(() =>
              createAddressPreview(t("noteLockedTitle")),
            );
          return note?.note.trim()
            ? createTooltip((view) => createNotePreview(note, view))
            : addressPreview;
        });
    }

    return addressPreview;
  },
  { hoverTime: HOVER_TIME_MS, hideOnChange: true },
);
