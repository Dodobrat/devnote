import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAtom, useAtomValue } from "jotai";
import {
  LaptopMinimalIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SunIcon,
} from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { ShortcutsDialog } from "~/components/shortcuts/shortcuts-dialog";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldTitle,
} from "~/components/ui/field";
import { useTheme } from "~/hooks/use-theme";
import type { SidebarSide, Theme } from "~/schemas/preferences";
import {
  autosaveAtom,
  containedWidthAtom,
  installButtonAtom,
  installPromptAtom,
  sidebarSideAtom,
} from "~/store/atoms";

import { type Choice, ChoiceSetting } from "./choice-setting";
import { SettingsGroup } from "./settings-group";
import { SwitchSetting } from "./switch-setting";

const THEMES = [
  { value: "light", label: "settingsThemeLight", Icon: SunIcon },
  { value: "dark", label: "settingsThemeDark", Icon: MoonIcon },
  { value: "system", label: "settingsThemeSystem", Icon: LaptopMinimalIcon },
] as const satisfies readonly Choice<Theme>[];

const SIDEBAR_SIDES = [
  { value: "left", label: "settingsSidebarLeft", Icon: PanelLeftIcon },
  { value: "right", label: "settingsSidebarRight", Icon: PanelRightIcon },
] as const satisfies readonly Choice<SidebarSide>[];

export function SettingsPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [sidebarSide, setSidebarSide] = useAtom(sidebarSideAtom);
  const installPrompt = useAtomValue(installPromptAtom);

  return (
    <>
      <PageHeader title={t("navSettings")} />
      <PageContent>
        <div className="grid gap-8">
          <SettingsGroup title={t("settingsAppearance")}>
            <ChoiceSetting
              title={t("settingsTheme")}
              description={t("settingsThemeDescription")}
              choices={THEMES}
              value={theme}
              onChange={setTheme}
            />
            <ChoiceSetting
              title={t("settingsSidebar")}
              description={t("settingsSidebarDescription")}
              choices={SIDEBAR_SIDES}
              value={sidebarSide}
              onChange={setSidebarSide}
            />
            <SwitchSetting
              title={t("settingsContainedWidth")}
              description={t("settingsContainedWidthDescription")}
              atom={containedWidthAtom}
            />
          </SettingsGroup>
          <SettingsGroup title={t("settingsEditor")}>
            <SwitchSetting
              title={t("settingsAutosave")}
              description={t("settingsAutosaveDescription")}
              atom={autosaveAtom}
            />
          </SettingsGroup>
          <SettingsGroup title={t("settingsApp")}>
            <ShortcutsSetting />
            {/* Without an offer to install, as in the installed app, there is no button to show or hide. */}
            {installPrompt && (
              <SwitchSetting
                title={t("settingsInstallButton")}
                description={t("settingsInstallButtonDescription")}
                atom={installButtonAtom}
              />
            )}
            <ChangelogSetting />
          </SettingsGroup>
        </div>
      </PageContent>
    </>
  );
}

function ShortcutsSetting() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Field
      orientation="horizontal"
      className="p-4 has-[>[data-slot=field-content]]:items-center"
    >
      <FieldContent>
        <FieldTitle>{t("shortcutsTitle")}</FieldTitle>
        <FieldDescription>{t("settingsShortcutsDescription")}</FieldDescription>
      </FieldContent>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {t("settingsShortcutsShow")}
      </Button>
      <ShortcutsDialog open={isOpen} onOpenChange={setIsOpen} />
    </Field>
  );
}

function ChangelogSetting() {
  const { t } = useTranslation();

  return (
    <Field
      orientation="horizontal"
      className="p-4 has-[>[data-slot=field-content]]:items-center"
    >
      <FieldContent>
        <FieldTitle>{t("navChangelog")}</FieldTitle>
        <FieldDescription>{t("settingsChangelogDescription")}</FieldDescription>
      </FieldContent>
      <ButtonLink to="/app/changelog" variant="outline">
        {t("settingsChangelogShow")}
      </ButtonLink>
    </Field>
  );
}
