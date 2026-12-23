import { useTranslation } from "react-i18next";
import { useSetAtom } from "jotai";

import { Logo } from "~/components/brand/logo";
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
      <SidebarMenuItem>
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
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
