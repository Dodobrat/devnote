import { type EditorView, Facet } from "@uiw/react-codemirror";

import { createImageMarkdown, getImageId } from "~/lib/notes/note-images";
import type { NoteImage } from "~/schemas/notes/images";

import { findImage } from "../images/find-image";

export type OpenedBoard = {
  view: EditorView;
  // `null` for a new drawing.
  imageId: NoteImage["id"] | null;
};

type OpenBoard = (board: OpenedBoard) => void;

export const openBoardFacet = Facet.define<OpenBoard, OpenBoard | null>({
  combine: ([openBoard]) => openBoard ?? null,
});

// The images that are drawings. Only what is in an image tells, so it is known once the image is loaded.
const boardIds = new Set<NoteImage["id"]>();

export function rememberBoard(id: NoteImage["id"]) {
  boardIds.add(id);
}

export function getBoardId(address: string) {
  const id = getImageId(address);
  return id && boardIds.has(id) ? id : null;
}

// Puts a saved drawing in the text: in place of the one that was opened, or where the cursor is.
export function putBoardInText({
  view,
  imageId,
  savedId,
  description,
}: OpenedBoard & {
  // `null` when everything in it was deleted, and then it leaves the text too.
  savedId: NoteImage["id"] | null;
  description: string;
}) {
  // The user has left the note: an image that no note shows is deleted later.
  if (!view.dom.isConnected) return;
  if (savedId) rememberBoard(savedId);

  const { state } = view;
  const positions = imageId
    ? [...state.doc.toString().matchAll(new RegExp(imageId, "g"))]
    : [];
  if (positions.length > 0)
    view.dispatch({
      changes: positions.flatMap(({ index }) => {
        if (savedId)
          return {
            from: index,
            to: index + savedId.length,
            insert: savedId,
          };
        const image = findImage({ state, pos: index });
        return image ? { from: image.from, to: image.to } : [];
      }),
      userEvent: "input",
    });
  else if (savedId)
    view.dispatch(
      state.replaceSelection(
        createImageMarkdown({ id: savedId, fileName: description }),
      ),
      { scrollIntoView: true, userEvent: "input" },
    );
}
