import type { QueryClient } from "@tanstack/react-query";

import { noteQueryKeys, notesQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

// Puts a note whose text was saved in the cache as it is, so an autosave does not read every note again. Its title, folder
// and order did not change, so the list stays in order.
export function updateSavedNoteInCache({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) {
  queryClient.setQueryData(noteQueryKeys.detail(note.id), note);
  queryClient.setQueryData(notesQueryOptions().queryKey, (notes) =>
    notes?.map((other) => (other.id === note.id ? note : other)),
  );
}
