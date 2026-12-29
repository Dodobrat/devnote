import { type EditorView, WidgetType } from "@uiw/react-codemirror";

import { isBoard } from "~/lib/notes/boards";
import { getImageId, type ImageLayout } from "~/lib/notes/note-images";
import type { NoteImage } from "~/schemas/notes/images";

import { rememberBoard } from "../boards/note-boards";
import { findImage, type ImageInText } from "./find-image";
import { createImageIcon } from "./image-icon";
import { noteImagesFacet, openImage } from "./note-images";

const REMOTE_IMAGE = /^(?:https?:\/\/|data:image\/)/i;

// The sizes of the images shown before, so one that comes back in view has its place from the start and moves no text.
const imageSizes = new Map<string, { width: number; height: number }>();

const rememberSize = (
  address: string,
  { naturalWidth: width, naturalHeight: height }: HTMLImageElement,
) => {
  // An SVG can have no size of its own.
  if (width > 0 && height > 0) imageSizes.set(address, { width, height });
};

// For an image that is about to be added, so it has its place before it is shown.
export function readImageSize({
  id,
  file,
}: {
  id: NoteImage["id"];
  file: Blob;
}) {
  return new Promise<void>((resolve) => {
    const image = new Image();
    const finish = () => {
      URL.revokeObjectURL(image.src);
      rememberSize(`/image/${id}`, image);
      resolve();
    };
    image.onload = finish;
    // Without a size it is shown all the same.
    image.onerror = finish;
    image.src = URL.createObjectURL(file);
  });
}

type DrawnImage = {
  address: string;
  layout: ImageLayout;
  description: string;
  // As a tag gives it.
  size?: Pick<ImageInText, "width" | "height">;
};

// An image as it is drawn in the text, without what a click on it does.
export function createImageElement({
  view,
  address,
  layout,
  description,
  size: tagSize = {},
}: DrawnImage & { view: EditorView }) {
  const wrapper = document.createElement("span");
  wrapper.className = "cm-image";
  wrapper.dataset.layout = layout;
  const image = document.createElement("img");
  image.alt = description;
  image.referrerPolicy = "no-referrer";
  image.draggable = false;
  wrapper.append(image);

  const setSize = () => {
    const size = imageSizes.get(address);
    if (!size) return;
    const ratio = size.width / size.height;
    const { height, width = height ? height * ratio : size.width } = tagSize;
    image.style.aspectRatio = String(ratio);
    wrapper.style.setProperty(
      "--image-width",
      `min(100%, ${width}px, ${ratio} * 70svh)`,
    );
  };
  const showMissing = () => {
    const missing = document.createElement("del");
    missing.className = "cm-image-missing";
    missing.textContent = description || address;
    wrapper.replaceChildren(missing);
    view.requestMeasure();
  };
  const id = getImageId(address);

  setSize();
  // Only in a place that has its size.
  const icon = imageSizes.has(address) ? createImageIcon() : null;
  if (icon) wrapper.append(icon);
  image.onload = () => {
    // The browser keeps what it has shown.
    if (id) URL.revokeObjectURL(image.src);
    rememberSize(address, image);
    icon?.remove();
    setSize();
    view.requestMeasure();
  };
  image.onerror = showMissing;

  if (id)
    view.state
      .facet(noteImagesFacet)
      ?.loadImage(id)
      .then(async (blob) => {
        if (!blob) {
          showMissing();
          return;
        }
        if (await isBoard(blob)) {
          rememberBoard(id);
          wrapper.dataset.board = "";
        }
        image.src = URL.createObjectURL(blob);
      })
      .catch(showMissing);
  else if (REMOTE_IMAGE.test(address)) image.src = address;
  else showMissing();
  return wrapper;
}

export class ImageWidget extends WidgetType {
  readonly address: string;
  readonly layout: ImageLayout;
  readonly description: string;
  readonly isSelected: boolean;
  readonly size: Pick<ImageInText, "width" | "height">;

  constructor({
    address,
    layout,
    description,
    isSelected,
    size,
  }: Pick<
    ImageWidget,
    "address" | "layout" | "description" | "isSelected" | "size"
  >) {
    super();
    this.address = address;
    this.layout = layout;
    this.description = description;
    this.isSelected = isSelected;
    this.size = size;
  }

  hasSizeOf({ size }: ImageWidget) {
    return this.size.width === size.width && this.size.height === size.height;
  }

  eq(other: ImageWidget) {
    return (
      this.address === other.address &&
      this.layout === other.layout &&
      this.description === other.description &&
      this.isSelected === other.isSelected &&
      this.hasSizeOf(other)
    );
  }

  // Selecting the image, or changing its layout or description, does not load it again.
  updateDOM(dom: HTMLElement, _view: EditorView, from: ImageWidget) {
    const image = dom.querySelector("img");
    if (!image || from.address !== this.address || !this.hasSizeOf(from))
      return false;
    image.alt = this.description;
    dom.dataset.layout = this.layout;
    dom.classList.toggle("cm-image-selected", this.isSelected);
    return true;
  }

  // The cursor beside an image at a side is where its line is written. CodeMirror would draw it at the edge of the image, as high as
  // that is. It has such a buffer next to an image wherever no text is.
  coordsAt(dom: HTMLElement) {
    if (this.layout !== "left" && this.layout !== "right") return null;
    const buffer = [dom.nextElementSibling, dom.previousElementSibling].find(
      (sibling) => sibling?.classList.contains("cm-widgetBuffer"),
    );
    return buffer?.getBoundingClientRect() ?? null;
  }

  toDOM(view: EditorView) {
    const wrapper = createImageElement({
      view,
      address: this.address,
      layout: this.layout,
      description: this.description,
      size: this.size,
    });
    wrapper.classList.toggle("cm-image-selected", this.isSelected);
    wrapper.onmousedown = (event) => {
      event.preventDefault();
      view.focus();
      const pos = view.posAtDOM(wrapper);
      if (event.detail > 1) {
        openImage({ view, pos });
        return;
      }
      const found = findImage({ state: view.state, pos });
      if (found)
        view.dispatch({ selection: { anchor: found.from, head: found.to } });
    };
    return wrapper;
  }
}
