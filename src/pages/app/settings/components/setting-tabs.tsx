import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";

type SettingTabsProps<Value extends string> = {
  label: string;
  value: Value;
  onValueChange: (value: Value) => void;
  options: readonly { value: Value; label: string; Icon?: LucideIcon }[];
};

export function SettingTabs<Value extends string>({
  label,
  value,
  onValueChange,
  options,
}: SettingTabsProps<Value>) {
  return (
    <Tabs value={value} onValueChange={onValueChange}>
      <TabsList aria-label={label}>
        {options.map(({ value, label, Icon }) => (
          <TabsTrigger key={value} value={value}>
            {Icon && <Icon />}
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export function ToggleTabs({
  label,
  isOn,
  onToggle,
}: {
  label: string;
  isOn: boolean;
  onToggle: (isOn: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <SettingTabs
      label={label}
      value={isOn ? "on" : "off"}
      onValueChange={(value) => onToggle(value === "on")}
      options={[
        { value: "on", label: t("enabled") },
        { value: "off", label: t("disabled") },
      ]}
    />
  );
}
