import { useTranslation } from "react-i18next";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import type { LucideIcon } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

import { SettingRow } from "./setting-row";

export type Choice<Value extends string> = {
  value: Value;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
};

export function ChoiceSetting<Value extends string>({
  title,
  description,
  choices,
  value,
  onChange,
}: {
  title: string;
  description: string;
  choices: readonly Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const { t } = useTranslation();
  // More of them do not fit in one row on a phone, and joined ones cannot wrap: two in each there.
  const isJoined = choices.length <= 3;

  return (
    <SettingRow
      title={title}
      description={description}
      orientation="responsive"
    >
      <ToggleGroup
        aria-label={title}
        variant="outline"
        spacing={isJoined ? 0 : 1}
        className={cn(
          !isJoined && "flex-wrap *:basis-2/5 @md/field-group:*:basis-auto",
        )}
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
    </SettingRow>
  );
}
