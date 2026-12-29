import {
  Decoration,
  EditorSelection,
  EditorView,
  type Extension,
  layer,
  RectangleMarker,
  StateEffect,
  StateField,
  WidgetType,
} from "@uiw/react-codemirror";
import type { TFunction } from "i18next";

import { isImage } from "~/lib/notes/note-images";
import { getDraggedNoteId } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

import { createImageIcon } from "./images/image-icon";

type DropZone = {
  // Where it would land.
  pos: number;
  // The note it adds a link to.
  noteId: Note["id"] | null;
  hasImage: boolean;
};

const setDropZone = StateEffect.define<DropZone | null>();

export const dropZoneField = StateField.define<DropZone | null>({
  create: () => null,
  // A change of the text is most often the drop itself. After any other, the next `dragover` brings it back.
  update: (current, { docChanged, effects }) =>
    effects.reduce(
      (zone, effect) => (effect.is(setDropZone) ? effect.value : zone),
      docChanged ? null : current,
    ),
});

// Of what shows in the text where a drop would add it.
export const DROP_PREVIEW_CLASS = "cm-drop-preview";

// Where it is without the preview. That moves the text after it, which could then not be reached.
const findLandingPosition = (
  view: EditorView,
  { clientX, clientY }: DragEvent,
) => {
  const preview = view.contentDOM.querySelector<HTMLElement>(
    `.${DROP_PREVIEW_CLASS}`,
  );
  if (preview) preview.hidden = true;
  const pos = view.posAtCoords({ x: clientX, y: clientY }, false);
  if (preview) {
    preview.hidden = false;
    // CodeMirror may have measured the lines without it.
    view.requestMeasure();
  }
  return pos;
};

export function showDropZone(view: EditorView, zone: DropZone | null) {
  const shown = view.state.field(dropZoneField);
  if (
    shown?.pos === zone?.pos &&
    shown?.noteId === zone?.noteId &&
    shown?.hasImage === zone?.hasImage
  )
    return;
  view.dispatch({ effects: setDropZone.of(zone) });
}

const dragObservers = EditorView.domEventObservers({
  dragover: (event, view) =>
    showDropZone(view, {
      pos: findLandingPosition(view, event),
      noteId: getDraggedNoteId(event.dataTransfer),
      // The files themselves can only be read once they are dropped.
      hasImage: [...(event.dataTransfer?.items ?? [])].some(isImage),
    }),
  dragleave: ({ relatedTarget }, view) => {
    // Not when it goes from one line to the next.
    if (
      !(relatedTarget instanceof Node) ||
      !view.contentDOM.contains(relatedTarget)
    )
      showDropZone(view, null);
  },
  dragend: (_event, view) => showDropZone(view, null),
  // After the handlers of the drop, which put it where this says.
  drop: (_event, view) => queueMicrotask(() => showDropZone(view, null)),
});

// Not in the shape of the image: until the drop, a browser tells only its type.
class ImagePreviewWidget extends WidgetType {
  eq() {
    return true;
  }

  toDOM() {
    const box = createImageIcon();
    box.classList.add(DROP_PREVIEW_CLASS);
    return box;
  }
}

const imagePreview = EditorView.decorations.compute(
  [dropZoneField],
  (state) => {
    const zone = state.field(dropZoneField);
    if (!zone?.hasImage || zone.noteId) return Decoration.none;
    return Decoration.set(
      Decoration.widget({ widget: new ImagePreviewWidget(), side: 1 }).range(
        zone.pos,
      ),
    );
  },
);

// Instead of CodeMirror's own `dropCursor`, which shows nothing beside or below the text, where a drop lands too.
const dropCursor = layer({
  above: true,
  class: "cm-dropCursorLayer",
  update: ({ startState, state }) =>
    startState.field(dropZoneField) !== state.field(dropZoneField),
  markers: (view) => {
    const zone = view.state.field(dropZoneField);
    // A preview shows the place itself.
    return zone && !zone.noteId && !zone.hasImage
      ? RectangleMarker.forRange(
          view,
          "cm-dropCursor",
          EditorSelection.cursor(zone.pos),
        )
      : [];
  },
});

// Shows where what is dragged over the text lands, and what becomes of a note or an image.
export const dropZone = (t: TFunction): Extension => [
  dropZoneField,
  dragObservers,
  imagePreview,
  dropCursor,
  EditorView.editorAttributes.compute(
    [dropZoneField],
    (state): Record<string, string> => {
      const zone = state.field(dropZoneField);
      if (zone?.noteId) return { "data-drop-label": t("editorDropNote") };
      if (zone?.hasImage) return { "data-drop-label": t("editorDropImage") };
      return {};
    },
  ),
];
