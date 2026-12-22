import { createFileRoute } from "@tanstack/react-router";

import { NewNotePage } from "~/pages/note/components/new-note-page";

export const Route = createFileRoute("/note/new")({
  component: NewNotePage,
});
