import { createFileRoute } from "@tanstack/react-router";

import { NotePage, NotePagePending } from "~/pages/note/components/note-page";
import { noteQueryOptions } from "~/queries/notes/notes";
import { jotaiStore, lastOpenedNoteAtom } from "~/store/atoms";

const rememberNote = ({ params }: { params: { noteId: string } }) =>
  jotaiStore.set(lastOpenedNoteAtom, params.noteId);

export const Route = createFileRoute("/note/$noteId")({
  // Awaited: the note comes from this browser in a few milliseconds, so the previous page stays until then instead of a
  // skeleton that flashes by.
  loader: async ({ context: { queryClient }, params: { noteId } }) => {
    await queryClient.query(noteQueryOptions(noteId));
  },
  onEnter: rememberNote,
  // From one note to another.
  onStay: rememberNote,
  component: NotePage,
  pendingComponent: NotePagePending,
});
