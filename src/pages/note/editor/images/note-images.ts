import {
  type Command,
  type EditorState,
  EditorView,
  type Extension,
  Facet,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";
import {
  createImageAddress,
  type ImageLayout,
  isImage,
  parseImageAddress,
} from "~/lib/notes/note-images";
import type { NoteImage } from "~/schemas/notes/images";

import { getBoardId, openBoardFacet } from "../boards/note-boards";
import { createKeymap } from "../create-keymap";
import { dropZoneField } from "../drop-zone";
import { findImage } from "./find-image";

type NoteImages = {
  loadImage: (id: NoteImage["id"]) => Promise<Blob | null>;
  // Puts them in the text once they are stored, over what is selected.
  addImages: (images: { view: EditorView; files: readonly File[] }) => void;
};

export const noteImagesFacet = Facet.define<NoteImages, NoteImages | null>({
  combine: ([noteImages]) => noteImages ?? null,
});

// The image that is all of the selection, and nothing else is.
export function findSelectedImage(state: EditorState) {
  const { from, to } = state.selection.main;
  const image = findImage({ state, pos: from });
  if (image?.from !== from || image.to !== to) return null;
  const { url } = image;
  return {
    from,
    url,
    ...parseImageAddress(state.sliceDoc(url.from, url.to)),
  };
}

export function setImageLayout({
  view,
  layout,
}: {
  view: EditorView;
  layout: ImageLayout;
}) {
  const image = findSelectedImage(view.state);
  if (!image) return;
  const { url, address } = image;
  view.dispatch({
    changes: { ...url, insert: createImageAddress({ address, layout }) },
    userEvent: "input",
  });
}

// Selects the description, which shows the text of the image.
function editImage({ view, pos }: { view: EditorView; pos: number }) {
  const image = findImage({ state: view.state, pos });
  if (!image) return false;
  const { from, to, before, after } = image.description;
  const insert = before + view.state.sliceDoc(from, to) + after;
  view.dispatch({
    changes: before ? { from, to, insert } : undefined,
    selection: { anchor: from + before.length, head: to + before.length },
    userEvent: before ? "input" : "select",
  });
  return true;
}

// Opens a drawing, and selects the description of any other image.
export function openImage({ view, pos }: { view: EditorView; pos: number }) {
  const image = findImage({ state: view.state, pos });
  const imageId = image && getBoardId(parseImageAddress(image.address).address);
  const openBoard = view.state.facet(openBoardFacet);
  if (!imageId || !openBoard) return editImage({ view, pos });
  openBoard({ view, imageId });
  return true;
}

const addImages = (view: EditorView, data: DataTransfer | null) => {
  const files = [...(data?.files ?? [])].filter(isImage);
  if (files.length === 0) return false;
  view.state.facet(noteImagesFacet)?.addImages({ view, files });
  return true;
};

const imageFiles = EditorView.domEventHandlers({
  // Text copied from an office app comes with a picture of itself: the text is what is wanted.
  paste: ({ clipboardData }, view) =>
    !clipboardData?.getData("text/plain") && addImages(view, clipboardData),
  drop: (event, view) => {
    if (![...(event.dataTransfer?.files ?? [])].some(isImage)) return false;
    event.preventDefault();
    view.focus();
    view.dispatch({
      selection: {
        anchor:
          view.state.field(dropZoneField, false)?.pos ??
          view.posAtCoords({ x: event.clientX, y: event.clientY }, false),
      },
    });
    return addImages(view, event.dataTransfer);
  },
});

export const editImageAtCursor: Command = (view) =>
  editImage({ view, pos: view.state.selection.main.from });

export const openImageAtCursor: Command = (view) =>
  openImage({ view, pos: view.state.selection.main.from });

export const noteImages: Extension = [
  imageFiles,
  createKeymap([{ key: EDITOR_KEYS.openAtCursor, run: openImageAtCursor }]),
];
