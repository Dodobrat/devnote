import { useId } from "react";
import { useAtom } from "jotai";

import { Switch } from "~/components/ui/switch";
import type { autosaveAtom } from "~/store/atoms";

import { SettingRow } from "./setting-row";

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
  const descriptionId = useId();
  const [isOn, setIsOn] = useAtom(atom);

  return (
    <SettingRow
      title={title}
      description={description}
      labelFor={id}
      descriptionId={descriptionId}
      className="transition-colors hover:bg-muted/50"
    >
      <Switch
        id={id}
        aria-describedby={descriptionId}
        checked={isOn}
        onCheckedChange={(checked) => setIsOn(checked)}
      />
    </SettingRow>
  );
}
