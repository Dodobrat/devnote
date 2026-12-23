import { useTranslation } from "react-i18next";
import { SettingsIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";

export function SidebarSettingsLink() {
  const { t } = useTranslation();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ButtonLink
            to="/app/settings"
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            activeProps={{ className: "bg-muted text-foreground" }}
            aria-label={t("navSettings")}
          />
        }
      >
        <SettingsIcon />
      </TooltipTrigger>
      <TooltipContent>{t("navSettings")}</TooltipContent>
    </Tooltip>
  );
}
