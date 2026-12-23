import { useTranslation } from "react-i18next";
import type { ParseKeysWithoutVariables } from "i18next";
import type { LucideIcon } from "lucide-react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldTitle,
} from "~/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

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
