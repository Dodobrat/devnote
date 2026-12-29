import { useTranslation } from "react-i18next";
import { SettingsIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { ButtonTooltip } from "~/components/buttons/button-tooltip";

export function SidebarSettingsLink() {
  const { t } = useTranslation();

  return (
    <ButtonTooltip
      label={t("navSettings")}
      render={
        <ButtonLink
          to="/app/settings"
          variant="ghost"
          size="icon"
          className="text-muted-foreground"
          activeProps={{ className: "bg-muted text-foreground" }}
        />
      }
    >
      <SettingsIcon />
    </ButtonTooltip>
  );
}
