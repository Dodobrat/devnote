import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  type EditorState,
  EditorView,
  type Extension,
  Facet,
  keymap,
  WidgetType,
} from "@uiw/react-codemirror";

import {
  createImageAddress,
  getImageId,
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

const findImage = (state: EditorState, pos: number) => {
  for (const side of [1, -1] as const) {
    let node = syntaxTree(state).resolveInner(pos, side);
    while (!node.type.is("Image") && node.parent) node = node.parent;
    if (node.type.is("Image")) return node;
  }
  return null;
};

// The image that is all of the selection, and nothing else is.
export function findSelectedImage(state: EditorState) {
  const { from, to } = state.selection.main;
  const image = findImage(state, from);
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
const editImage = (view: EditorView, pos: number) => {
  const [open, close] =
    findImage(view.state, pos)?.getChildren("LinkMark") ?? [];
  if (!open || !close) return false;
  view.dispatch({ selection: { anchor: open.to, head: close.from } });
  return true;
};

const REMOTE_IMAGE = /^(?:https?:\/\/|data:image\/)/i;

// The sizes of the images shown before, so one that comes back in view has its place from the start and moves no text.
const imageSizes = new Map<string, { width: number; height: number }>();

export class ImageWidget extends WidgetType {
  readonly address: string;
  readonly layout: ImageLayout;
  readonly description: string;
  readonly isSelected: boolean;

  constructor({
    address,
    layout,
    description,
    isSelected,
  }: Pick<ImageWidget, "address" | "layout" | "description" | "isSelected">) {
    super();
    this.address = address;
    this.layout = layout;
    this.description = description;
    this.isSelected = isSelected;
  }

  eq(other: ImageWidget) {
    return (
      this.address === other.address &&
      this.layout === other.layout &&
      this.description === other.description &&
      this.isSelected === other.isSelected
    );
  }

  // Selecting the image, or changing its layout or description, does not load it again.
  updateDOM(dom: HTMLElement, _view: EditorView, from: ImageWidget) {
    const image = dom.querySelector("img");
    if (!image || from.address !== this.address) return false;
    image.alt = this.description;
    dom.dataset.layout = this.layout;
    dom.classList.toggle("cm-image-selected", this.isSelected);
    return true;
  }

  toDOM(view: EditorView) {
    const wrapper = document.createElement("span");
    wrapper.className = "cm-image";
    wrapper.dataset.layout = this.layout;
    wrapper.classList.toggle("cm-image-selected", this.isSelected);
    const image = document.createElement("img");
    image.alt = this.description;
    image.referrerPolicy = "no-referrer";
    image.draggable = false;
    wrapper.append(image);

    const setSize = () => {
      const size = imageSizes.get(this.address);
      if (!size) return;
      const ratio = size.width / size.height;
      image.style.aspectRatio = String(ratio);
      image.style.setProperty(
        "--image-width",
        `min(100%, ${size.width}px, ${ratio} * 70svh)`,
      );
    };
    const showMissing = () => {
      const missing = document.createElement("del");
      missing.className = "cm-image-missing";
      missing.textContent = this.description || this.address;
      wrapper.replaceChildren(missing);
      view.requestMeasure();
    };
    const id = getImageId(this.address);

    setSize();
    image.onload = () => {
      // The browser keeps what it has shown.
      if (id) URL.revokeObjectURL(image.src);
      // An SVG can have no size of its own.
      if (image.naturalWidth > 0 && image.naturalHeight > 0)
        imageSizes.set(this.address, {
          width: image.naturalWidth,
          height: image.naturalHeight,
        });
      setSize();
      view.requestMeasure();
    };
    image.onerror = showMissing;

    if (id)
      view.state
        .facet(noteImagesFacet)
        ?.loadImage(id)
        .then((blob) => {
          if (blob) image.src = URL.createObjectURL(blob);
          else showMissing();
        })
        .catch(showMissing);
    else if (REMOTE_IMAGE.test(this.address)) image.src = this.address;
    else showMissing();

    wrapper.onmousedown = (event) => {
      event.preventDefault();
      view.focus();
      const pos = view.posAtDOM(wrapper);
      if (event.detail > 1) {
        editImage(view, pos);
        return;
      }
      const node = findImage(view.state, pos);
      if (node)
        view.dispatch({ selection: { anchor: node.from, head: node.to } });
    };
    return wrapper;
  }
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
  editImage(view, view.state.selection.main.from);

export const noteImages: Extension = [
  imageFiles,
  keymap.of([{ key: "Alt-Enter", run: editImageAtCursor }]),
];
