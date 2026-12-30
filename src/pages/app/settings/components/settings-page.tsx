import { useState } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { useAtom, useAtomValue } from "jotai";
import {
  AppWindowIcon,
  BookOpenIcon,
  CloudIcon,
  LaptopMinimalIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SunIcon,
  TerminalIcon,
} from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { PendingButton } from "~/components/buttons/pending-button";
import { RestoreBackupDialog } from "~/components/notes/restore-backup-dialog";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { ShortcutsDialog } from "~/components/shortcuts/shortcuts-dialog";
import { Button } from "~/components/ui/button";
import { useBackup } from "~/hooks/notes/use-backup";
import { useTheme } from "~/hooks/use-theme";
import type { SidebarSide, Style, Theme } from "~/schemas/preferences";
import {
  autosaveAtom,
  containedWidthAtom,
  contentsAtom,
  installButtonAtom,
  installPromptAtom,
  lastBackupAtAtom,
  sidebarSideAtom,
  styleAtom,
} from "~/store/atoms";

import { type Choice, ChoiceSetting } from "./choice-setting";
import { PaletteSetting } from "./palette-setting";
import { SettingRow } from "./setting-row";
import { SettingsGroup } from "./settings-group";
import { SwitchSetting } from "./switch-setting";

const THEMES = [
  { value: "light", label: "settingsThemeLight", Icon: SunIcon },
  { value: "dark", label: "settingsThemeDark", Icon: MoonIcon },
  { value: "system", label: "settingsThemeSystem", Icon: LaptopMinimalIcon },
] as const satisfies readonly Choice<Theme>[];

const STYLES = [
  { value: "default", label: "settingsStyleDefault", Icon: AppWindowIcon },
  { value: "terminal", label: "settingsStyleTerminal", Icon: TerminalIcon },
  { value: "paper", label: "settingsStylePaper", Icon: BookOpenIcon },
  { value: "soft", label: "settingsStyleSoft", Icon: CloudIcon },
] as const satisfies readonly Choice<Style>[];

const SIDEBAR_SIDES = [
  { value: "left", label: "settingsSidebarLeft", Icon: PanelLeftIcon },
  { value: "right", label: "settingsSidebarRight", Icon: PanelRightIcon },
] as const satisfies readonly Choice<SidebarSide>[];

export function SettingsPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [style, setStyle] = useAtom(styleAtom);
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
              title={t("settingsStyle")}
              description={t("settingsStyleDescription")}
              choices={STYLES}
              value={style}
              onChange={setStyle}
            />
            <PaletteSetting />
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
            <SwitchSetting
              title={t("settingsContents")}
              description={t("settingsContentsDescription")}
              atom={contentsAtom}
            />
          </SettingsGroup>
          <SettingsGroup title={t("backupTitle")}>
            <BackupSetting />
            <RestoreSetting />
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

function BackupSetting() {
  const { t } = useTranslation();
  const lastBackupAt = useAtomValue(lastBackupAtAtom);
  const { mutate, isPending } = useBackup();

  return (
    <SettingRow
      title={t("backupCreate")}
      description={
        lastBackupAt > 0
          ? t("backupLast", { date: format(lastBackupAt, "dd MMM yyyy") })
          : t("backupNever")
      }
    >
      <PendingButton
        variant="outline"
        isPending={isPending}
        pendingLabel={t("backupCreating")}
        onClick={() => mutate()}
      >
        {t("backupButton")}
      </PendingButton>
    </SettingRow>
  );
}

function RestoreSetting() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SettingRow
      title={t("backupRestoreTitle")}
      description={t("backupRestoreSetting")}
    >
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {t("backupRestore")}
      </Button>
      <RestoreBackupDialog open={isOpen} onClose={() => setIsOpen(false)} />
    </SettingRow>
  );
}

function ShortcutsSetting() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SettingRow
      title={t("shortcutsTitle")}
      description={t("settingsShortcutsDescription")}
    >
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {t("settingsShortcutsShow")}
      </Button>
      <ShortcutsDialog open={isOpen} onClose={() => setIsOpen(false)} />
    </SettingRow>
  );
}

function ChangelogSetting() {
  const { t } = useTranslation();

  return (
    <SettingRow
      title={t("navChangelog")}
      description={t("settingsChangelogDescription")}
    >
      <ButtonLink to="/app/changelog" variant="outline">
        {t("settingsChangelogShow")}
      </ButtonLink>
    </SettingRow>
  );
}
