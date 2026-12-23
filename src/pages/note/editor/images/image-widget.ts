import { type EditorView, WidgetType } from "@uiw/react-codemirror";

import { getImageId, type ImageLayout } from "~/lib/notes/note-images";

import { editImage, findImage, noteImagesFacet } from "./note-images";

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
        editImage({ view, pos });
        return;
      }
      const node = findImage({ state: view.state, pos });
      if (node)
        view.dispatch({ selection: { anchor: node.from, head: node.to } });
    };
    return wrapper;
  }
}
