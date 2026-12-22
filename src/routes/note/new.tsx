import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

import { NewNotePage } from "~/pages/note/components/new-note-page";
import { folderIdSchema } from "~/schemas/notes/folders";

export const Route = createFileRoute("/note/new")({
  // The folder the note is created in; the top level without one.
  validateSearch: z.object({
    folderId: folderIdSchema.optional().catch(undefined),
  }),
  component: NewNotePage,
});
