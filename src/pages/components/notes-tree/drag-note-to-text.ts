import { createNoteLink, setDraggedLink } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

// dnd-kit follows the pointer without the drag events of the browser, so the text of the open note would not know of a drag from
// the tree. These send it the same events: it needs no code for the tree, and the tree none for the editor.

type NoteDrag = {
  text: Element;
  note: Pick<Note, "id" | "title">;
  position: { x: number; y: number };
};

// Whether the text took the event, as a drop target does by preventing the default.
const sendDragEvent = ({
  type,
  text,
  note,
  position,
}: NoteDrag & { type: "dragover" | "dragleave" | "drop" }) => {
  const dataTransfer = new DataTransfer();
  setDraggedLink({
    data: dataTransfer,
    id: note.id,
    link: createNoteLink(note),
  });
  const event = new DragEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: position.x,
    clientY: position.y,
    dataTransfer,
  });
  text.dispatchEvent(event);
  return event.defaultPrevented;
};

// The text under the pointer that takes the note, if any. `previousText` is what this returned for the last move.
export function dragNoteOverText({
  previousText,
  note,
  position,
}: Omit<NoteDrag, "text"> & { previousText: Element | null }) {
  const text =
    document
      .elementFromPoint(position.x, position.y)
      ?.closest("[contenteditable=true]") ?? null;
  if (previousText && previousText !== text)
    leaveText({ text: previousText, note, position });
  return text && sendDragEvent({ type: "dragover", text, note, position })
    ? text
    : null;
}

export function leaveText(drag: NoteDrag) {
  sendDragEvent({ type: "dragleave", ...drag });
}

export function dropNoteInText(drag: NoteDrag) {
  sendDragEvent({ type: "drop", ...drag });
}
