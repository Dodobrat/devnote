import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ParseKeysWithoutVariables } from "i18next";
import { useAtom } from "jotai";
import {
  LaptopMinimalIcon,
  type LucideIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SunIcon,
} from "lucide-react";

import { ButtonLink } from "~/components/button-link";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { ShortcutsDialog } from "~/components/shortcuts-dialog";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "~/components/ui/field";
import { Switch } from "~/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { useTheme } from "~/hooks/use-theme";
import type { SidebarSide, Theme } from "~/schemas/preferences";
import {
  autosaveAtom,
  containedWidthAtom,
  installButtonAtom,
  sidebarSideAtom,
} from "~/store/atoms";

type Choice<Value extends string> = {
  value: Value;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
};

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
            <SwitchSetting
              title={t("settingsInstallButton")}
              description={t("settingsInstallButtonDescription")}
              atom={installButtonAtom}
            />
            <ChangelogSetting />
          </SettingsGroup>
        </div>
      </PageContent>
    </>
  );
}

function SettingsGroup({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <section className="grid gap-2">
      <h2 className="px-4 text-sm font-medium text-muted-foreground">
        {title}
      </h2>
      <FieldGroup className="gap-0 divide-y overflow-hidden rounded-xl border bg-card text-card-foreground">
        {children}
      </FieldGroup>
    </section>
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

type SettingProps = { title: string; description: string };

function ChoiceSetting<Value extends string>({
  title,
  description,
  choices,
  value,
  onChange,
}: SettingProps & {
  choices: readonly Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const { t } = useTranslation();

  return (
    <Field
      orientation="responsive"
      className="p-4 @md/field-group:has-[>[data-slot=field-content]]:items-center"
    >
      <FieldContent>
        <FieldTitle>{title}</FieldTitle>
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
      <ToggleGroup
        aria-label={title}
        variant="outline"
        spacing={0}
        value={[value]}
        onValueChange={([pressed]) => {
          // Nothing is pressed after a click on the current choice, which stays.
          const choice = choices.find((choice) => choice.value === pressed);
          if (choice) onChange(choice.value);
        }}
      >
        {choices.map(({ value: choice, label, Icon }) => (
          <ToggleGroupItem
            key={choice}
            value={choice}
            className="grow aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Icon data-icon="inline-start" />
            {t(label)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

function SwitchSetting({
  title,
  description,
  atom,
}: SettingProps & { atom: typeof autosaveAtom }) {
  const id = useId();
  const [isOn, setIsOn] = useAtom(atom);

  return (
    <Field
      orientation="horizontal"
      className="relative p-4 transition-colors hover:bg-muted/50 has-[>[data-slot=field-content]]:items-center"
    >
      <FieldContent>
        {/* Stretched over the whole setting, so a click anywhere on it is a click on the switch. */}
        <FieldLabel
          htmlFor={id}
          className="cursor-pointer after:absolute after:inset-0"
        >
          {title}
        </FieldLabel>
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        aria-describedby={`${id}-description`}
        checked={isOn}
        onCheckedChange={(checked) => setIsOn(checked)}
      />
    </Field>
  );
}
