import { createFileRoute, redirect } from "@tanstack/react-router";

import { noteQueryOptions } from "~/queries/notes/notes";
import { jotaiStore, lastOpenedNoteAtom } from "~/store/atoms";

export const Route = createFileRoute("/")({
  // The app opens where the user left off, unless that note is gone.
  beforeLoad: async ({ context: { queryClient } }) => {
    const noteId = jotaiStore.get(lastOpenedNoteAtom);
    const note = noteId
      ? await queryClient.query(noteQueryOptions(noteId)).catch(() => null)
      : null;
    if (!note) throw redirect({ to: "/note/new", replace: true });
    throw redirect({
      to: "/note/$noteId",
      params: { noteId: note.id },
      replace: true,
    });
  },
});
