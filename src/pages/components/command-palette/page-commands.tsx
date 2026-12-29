import { useTranslation } from "react-i18next";
import { type LinkProps, useNavigate } from "@tanstack/react-router";
import type { ParseKeysWithoutVariables } from "i18next";
import {
  ActivityIcon,
  GitMergeIcon,
  type LucideIcon,
  MilestoneIcon,
  RecycleIcon,
  SettingsIcon,
  StickyNotePlusIcon,
  WaypointsIcon,
} from "lucide-react";

import {
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "~/components/ui/command";
import { SHORTCUT_LABELS } from "~/lib/keyboard";

export const PAGES_PREFIX = "/";

// The app's own pages, beside the notes.
const APP_PAGES = [
  { to: "/app/activity", label: "navActivity", Icon: ActivityIcon },
  { to: "/app/changelog", label: "navChangelog", Icon: GitMergeIcon },
  { to: "/app/map", label: "navMap", Icon: WaypointsIcon },
  { to: "/app/settings", label: "navSettings", Icon: SettingsIcon },
  { to: "/app/trash", label: "navTrash", Icon: RecycleIcon },
] as const satisfies readonly {
  to: LinkProps["to"];
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];

export function PageCommands({
  prompt,
  onDone,
}: {
  prompt: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const goTo = (to: string) => {
    onDone();
    void navigate({ to });
  };

  return (
    <>
      <CommandGroup heading={t("commandPages")}>
        <CommandItem
          keywords={["/note/new"]}
          onSelect={() => goTo("/note/new")}
        >
          <StickyNotePlusIcon />
          {t("navNewNote")}
          <CommandShortcut>{SHORTCUT_LABELS.newNote}</CommandShortcut>
        </CommandItem>
        {APP_PAGES.map(({ to, label, Icon }) => (
          <CommandItem key={to} keywords={[to]} onSelect={() => goTo(to)}>
            <Icon />
            {t(label)}
          </CommandItem>
        ))}
      </CommandGroup>
      {prompt !== PAGES_PREFIX && (
        <CommandGroup forceMount>
          <CommandItem forceMount onSelect={() => goTo(prompt)}>
            <MilestoneIcon />
            {t("commandGoTo", { path: prompt })}
          </CommandItem>
        </CommandGroup>
      )}
    </>
  );
}
