import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useSetAtom } from "jotai";

import { GithubIcon } from "~/components/brand/github-icon";
import { Logo } from "~/components/brand/logo";
import { buttonVariants } from "~/components/ui/button";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { commandPaletteOpenAtom } from "~/store/atoms";

export function SidebarBrand() {
  const { t } = useTranslation();
  const setIsCommandPaletteOpen = useSetAtom(commandPaletteOpenAtom);

  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex gap-2">
        <SidebarMenuButton
          size="lg"
          title={SHORTCUT_LABELS.commandPalette}
          onClick={() => setIsCommandPaletteOpen(true)}
        >
          <Logo
            data-splash-target
            className="size-8! [--logo-blinks:4] group-hover/menu-button:[--logo-blinks:infinite] group-focus-visible/menu-button:[--logo-blinks:infinite]"
          />
          <span className="flex-1 truncate text-2xl leading-tight font-bold">
            DevNote
          </span>
          <span className="sr-only">{t("commandOpen")}</span>
        </SidebarMenuButton>
        <a
          href="https://github.com/Dodobrat/devnote"
          target="_blank"
          rel="noreferrer"
          aria-label={t("sidebarGithub")}
          className={cn(buttonVariants({ variant: "ghost" }), "size-12")}
        >
          <GithubIcon className="size-6" />
        </a>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
