import { createFileRoute } from "@tanstack/react-router";

import { WelcomeNotePage } from "~/pages/note/components/welcome-note-page";

export const Route = createFileRoute("/note/welcome")({
  component: WelcomeNotePage,
});
