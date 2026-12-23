import type { LinkProps } from "@tanstack/react-router";
import type { ParseKeysWithoutVariables } from "i18next";
import { GitMergeIcon, type LucideIcon, SettingsIcon } from "lucide-react";

// The app's own pages, beside the notes, for the command palette.
export const APP_PAGES = [
  { to: "/app/changelog", label: "navChangelog", Icon: GitMergeIcon },
  { to: "/app/settings", label: "navSettings", Icon: SettingsIcon },
] as const satisfies readonly {
  to: LinkProps["to"];
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];
