import type { EditorView } from "@uiw/react-codemirror";

import type { Note } from "~/schemas/notes/notes";

// The editor of a new note that was just saved. It is still there while the page of the saved note loads, so what is typed
// until then is only in it.
let savedNewNote: { noteId: Note["id"]; view: EditorView } | null = null;

export function leaveSavedNewNote(left: NonNullable<typeof savedNewNote>) {
  savedNewNote = left;
}

// Lets the user go on writing where they were: with the text and the cursor of the editor they saved the note in.
export function continueSavedNewNote({
  noteId,
  view,
}: NonNullable<typeof savedNewNote>) {
  const left = savedNewNote?.noteId === noteId ? savedNewNote.view : null;
  savedNewNote = null;
  if (!left) return;
  const { doc, selection } = left.state;
  view.dispatch({
    changes: doc.eq(view.state.doc)
      ? undefined
      : { from: 0, to: view.state.doc.length, insert: doc },
    selection,
    scrollIntoView: true,
  });
}
