import { createFileRoute } from "@tanstack/react-router";

import { ChangelogPage } from "~/pages/app/changelog/components/changelog-page";

export const Route = createFileRoute("/app/changelog")({
  component: ChangelogPage,
});
