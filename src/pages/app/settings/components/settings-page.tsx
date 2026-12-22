import { useTranslation } from "react-i18next";
import { useAtom } from "jotai";
import { LaptopMinimalIcon, MoonIcon, PencilIcon, SunIcon } from "lucide-react";

import { ButtonLink } from "~/components/button-link";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { PageSection } from "~/components/route/page-section";
import { useTheme } from "~/context/theme";
import {
  autosaveAtom,
  containedWidthAtom,
  installButtonAtom,
} from "~/store/atoms";

import { SettingTabs, ToggleTabs } from "./setting-tabs";

export function SettingsPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [isInstallButtonOn, setIsInstallButtonOn] = useAtom(installButtonAtom);
  const [isAutosaveOn, setIsAutosaveOn] = useAtom(autosaveAtom);
  const [isContainedWidth, setIsContainedWidth] = useAtom(containedWidthAtom);

  return (
    <>
      <PageHeader title={t("navSettings")} />
      <PageContent>
        <div className="grid gap-10">
          <PageSection
            title={t("settingsTheme")}
            description={t("settingsThemeDescription")}
          >
            <SettingTabs
              label={t("settingsTheme")}
              value={theme}
              onValueChange={setTheme}
              options={[
                {
                  value: "light",
                  label: t("settingsThemeLight"),
                  Icon: SunIcon,
                },
                {
                  value: "dark",
                  label: t("settingsThemeDark"),
                  Icon: MoonIcon,
                },
                {
                  value: "system",
                  label: t("settingsThemeSystem"),
                  Icon: LaptopMinimalIcon,
                },
              ]}
            />
          </PageSection>

          <PageSection
            title={t("settingsAutosave")}
            description={t("settingsAutosaveDescription")}
          >
            <ToggleTabs
              label={t("settingsAutosave")}
              isOn={isAutosaveOn}
              onToggle={setIsAutosaveOn}
            />
          </PageSection>

          <PageSection
            title={t("settingsContainedWidth")}
            description={t("settingsContainedWidthDescription")}
          >
            <ToggleTabs
              label={t("settingsContainedWidth")}
              isOn={isContainedWidth}
              onToggle={setIsContainedWidth}
            />
          </PageSection>

          <PageSection
            title={t("settingsInstallButton")}
            description={t("settingsInstallButtonDescription")}
          >
            <ToggleTabs
              label={t("settingsInstallButton")}
              isOn={isInstallButtonOn}
              onToggle={setIsInstallButtonOn}
            />
          </PageSection>

          <PageSection
            title={t("settingsWelcome")}
            description={t("settingsWelcomeDescription")}
          >
            <ButtonLink to="/note/welcome">
              <PencilIcon data-icon="inline-start" />
              {t("settingsWelcomeEdit")}
            </ButtonLink>
          </PageSection>
        </div>
      </PageContent>
    </>
  );
}
