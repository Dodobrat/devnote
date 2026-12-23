import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  type EditorState,
  EditorView,
  type Extension,
  Facet,
  keymap,
} from "@uiw/react-codemirror";

import {
  createImageAddress,
  type ImageLayout,
  parseImageAddress,
} from "~/lib/notes/note-images";
import type { NoteImage } from "~/schemas/notes/images";

type NoteImages = {
  loadImage: (id: NoteImage["id"]) => Promise<Blob | null>;
  // Puts them in the text once they are stored, over what is selected.
  addImages: (images: { view: EditorView; files: readonly File[] }) => void;
};

export const noteImagesFacet = Facet.define<NoteImages, NoteImages | null>({
  combine: ([noteImages]) => noteImages ?? null,
});

export function findImage({ state, pos }: { state: EditorState; pos: number }) {
  for (const side of [1, -1] as const) {
    let node = syntaxTree(state).resolveInner(pos, side);
    while (!node.type.is("Image") && node.parent) node = node.parent;
    if (node.type.is("Image")) return node;
  }
  return null;
}

// The image that is all of the selection, and nothing else is.
export function findSelectedImage(state: EditorState) {
  const { from, to } = state.selection.main;
  const image = findImage({ state, pos: from });
  const url = image?.getChild("URL");
  if (!url || image?.from !== from || image.to !== to) return null;
  return {
    from,
    url: { from: url.from, to: url.to },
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

// Selects the description, which shows the markdown of the image.
export function editImage({ view, pos }: { view: EditorView; pos: number }) {
  const [open, close] =
    findImage({ state: view.state, pos })?.getChildren("LinkMark") ?? [];
  if (!open || !close) return false;
  view.dispatch({ selection: { anchor: open.to, head: close.from } });
  return true;
}

const isImage = ({ type }: File) => type.startsWith("image/");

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
        anchor: view.posAtCoords({ x: event.clientX, y: event.clientY }, false),
      },
    });
    return addImages(view, event.dataTransfer);
  },
});

export const editImageAtCursor: Command = (view) =>
  editImage({ view, pos: view.state.selection.main.from });

export const noteImages: Extension = [
  imageFiles,
  keymap.of([{ key: "Alt-Enter", run: editImageAtCursor }]),
];
