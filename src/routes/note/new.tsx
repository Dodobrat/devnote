import { createFileRoute } from "@tanstack/react-router";

import { NewNotePage } from "~/pages/note/components/new-note-page";
import { newNoteSearchSchema } from "~/schemas/notes/notes";

export const Route = createFileRoute("/note/new")({
  validateSearch: newNoteSearchSchema,
  component: NewNotePage,
});
