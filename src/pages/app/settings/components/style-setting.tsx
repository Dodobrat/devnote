import { useTranslation } from "react-i18next";
import { useAtom } from "jotai";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { STYLES } from "~/constants/styles";
import { styleAtom } from "~/store/atoms";

import { SettingRow } from "./setting-row";

export function StyleSetting() {
  const { t } = useTranslation();
  const [style, setStyle] = useAtom(styleAtom);

  const options = STYLES.map(({ value, label, Icon }) => ({
    value,
    label: (
      <span className="flex items-center gap-2">
        <Icon />
        {t(label)}
      </span>
    ),
  }));

  return (
    <SettingRow
      title={t("settingsStyle")}
      description={t("settingsStyleDescription")}
    >
      <Select
        items={options}
        value={style}
        onValueChange={(picked) => picked && setStyle(picked)}
      >
        <SelectTrigger aria-label={t("settingsStyle")} className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </SettingRow>
  );
}
