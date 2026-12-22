import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import { noteQueryKeys } from "~/queries/notes/notes";
import type { Note, NotesPage } from "~/schemas/notes/notes";

const replaceInPage = (page: NotesPage, saved: Note): NotesPage => ({
  ...page,
  notes: page.notes.map((note) => (note.id === saved.id ? saved : note)),
});

// Puts a note whose text was saved in the cache as it is, so an autosave does not read every list again. Its title, order
// and pin did not change, so the lists stay in order.
export function updateSavedNoteInCache({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) {
  queryClient.setQueryData(noteQueryKeys.detail(note.id), note);
  queryClient.setQueriesData<InfiniteData<NotesPage>>(
    { queryKey: noteQueryKeys.lists() },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => replaceInPage(page, note)),
      },
  );
}
