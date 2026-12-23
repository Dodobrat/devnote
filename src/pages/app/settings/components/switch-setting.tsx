import { useId } from "react";
import { useAtom } from "jotai";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "~/components/ui/field";
import { Switch } from "~/components/ui/switch";
import type { autosaveAtom } from "~/store/atoms";

export function SwitchSetting({
  title,
  description,
  atom,
}: {
  title: string;
  description: string;
  atom: typeof autosaveAtom;
}) {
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
