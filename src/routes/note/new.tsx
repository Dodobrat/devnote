import { createFileRoute } from "@tanstack/react-router";

import { NewNotePage } from "~/pages/note/components/new-note-page";
import { noteQueryOptions } from "~/queries/notes/notes";
import { newNoteSearchSchema } from "~/schemas/notes/notes";

export const Route = createFileRoute("/note/new")({
  validateSearch: newNoteSearchSchema,
  loaderDeps: ({ search: { templateId } }) => ({ templateId }),
  // Awaited, so the editor starts with the text. There is no note for a template of the app, whose text is in the code.
  loader: async ({ context: { queryClient }, deps: { templateId } }) => {
    if (templateId) await queryClient.query(noteQueryOptions(templateId));
  },
  component: NewNotePage,
});
