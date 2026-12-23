import { useTranslation } from "react-i18next";
import { SettingsIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { SidebarFooter } from "~/components/ui/sidebar";

export function SidebarSettingsLink() {
  const { t } = useTranslation();

  return (
    <SidebarFooter className="border-t">
      <ButtonLink
        to="/app/settings"
        variant="ghost"
        size="sm"
        className="justify-start text-muted-foreground"
        activeProps={{ className: "bg-muted text-foreground" }}
      >
        <SettingsIcon data-icon="inline-start" />
        {t("navSettings")}
      </ButtonLink>
    </SidebarFooter>
  );
}
