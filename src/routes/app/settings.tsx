import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "~/pages/app/settings/components/settings-page";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
});
