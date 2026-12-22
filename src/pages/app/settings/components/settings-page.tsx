import { useTranslation } from "react-i18next";
import type { ParseKeysWithoutVariables } from "i18next";
import { useAtom } from "jotai";
import {
  LaptopMinimalIcon,
  type LucideIcon,
  MoonIcon,
  PencilIcon,
  SunIcon,
} from "lucide-react";

import { ButtonLink } from "~/components/button-link";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { PageSection } from "~/components/route/page-section";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { useTheme } from "~/hooks/use-theme";
import type { Theme } from "~/schemas/preferences";
import {
  autosaveAtom,
  containedWidthAtom,
  installButtonAtom,
} from "~/store/atoms";

const THEMES = [
  { value: "light", label: "settingsThemeLight", Icon: SunIcon },
  { value: "dark", label: "settingsThemeDark", Icon: MoonIcon },
  { value: "system", label: "settingsThemeSystem", Icon: LaptopMinimalIcon },
] as const satisfies readonly {
  value: Theme;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];

export function SettingsPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <>
      <PageHeader title={t("navSettings")} />
      <PageContent>
        <div className="grid gap-10">
          <PageSection
            title={t("settingsTheme")}
            description={t("settingsThemeDescription")}
          >
            <div
              role="group"
              aria-label={t("settingsTheme")}
              className="flex flex-wrap gap-2"
            >
              {THEMES.map(({ value, label, Icon }) => (
                <Button
                  key={value}
                  variant={theme === value ? "default" : "outline"}
                  aria-pressed={theme === value}
                  onClick={() => setTheme(value)}
                >
                  <Icon data-icon="inline-start" />
                  {t(label)}
                </Button>
              ))}
            </div>
          </PageSection>

          <SwitchSection
            title={t("settingsAutosave")}
            description={t("settingsAutosaveDescription")}
            atom={autosaveAtom}
          />
          <SwitchSection
            title={t("settingsContainedWidth")}
            description={t("settingsContainedWidthDescription")}
            atom={containedWidthAtom}
          />
          <SwitchSection
            title={t("settingsInstallButton")}
            description={t("settingsInstallButtonDescription")}
            atom={installButtonAtom}
          />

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

function SwitchSection({
  title,
  description,
  atom,
}: {
  title: string;
  description: string;
  atom: typeof autosaveAtom;
}) {
  const [isOn, setIsOn] = useAtom(atom);

  return (
    <PageSection title={title} description={description}>
      <Switch
        aria-label={title}
        checked={isOn}
        onCheckedChange={(checked) => setIsOn(checked)}
      />
    </PageSection>
  );
}
