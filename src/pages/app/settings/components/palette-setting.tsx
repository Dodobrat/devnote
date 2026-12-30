import { useTranslation } from "react-i18next";
import { useAtom } from "jotai";
import { CheckIcon } from "lucide-react";

import { ButtonTooltip } from "~/components/buttons/button-tooltip";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { PALETTES } from "~/constants/palettes";
import { paletteAtom } from "~/store/atoms";

import { SettingRow } from "./setting-row";

export function PaletteSetting() {
  const { t } = useTranslation();
  const [palette, setPalette] = useAtom(paletteAtom);

  return (
    <SettingRow
      title={t("settingsPalette")}
      description={t("settingsPaletteDescription")}
      orientation="responsive"
    >
      <ToggleGroup
        aria-label={t("settingsPalette")}
        spacing={1}
        value={[palette]}
        onValueChange={([pressed]) => {
          // Nothing is pressed after a click on the current palette, which stays.
          const choice = PALETTES.find(({ value }) => value === pressed);
          if (choice) setPalette(choice.value);
        }}
      >
        {PALETTES.map(({ value, label }) => (
          <ButtonTooltip
            key={value}
            label={t(label)}
            render={<ToggleGroupItem value={value} />}
          >
            {/* The color is what is picked here, so it also stays in forced colors mode. */}
            <span
              data-palette={value}
              className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground forced-color-adjust-none"
            >
              {value === palette && <CheckIcon className="size-3.5" />}
            </span>
          </ButtonTooltip>
        ))}
      </ToggleGroup>
    </SettingRow>
  );
}
