import { useTranslation } from "react-i18next";

import { ButtonLink } from "~/components/button-link";
import { SidebarFooter } from "~/components/ui/sidebar";

import { APP_PAGES } from "./app-pages";

export function SidebarLinks() {
  const { t } = useTranslation();

  return (
    <SidebarFooter className="flex-row gap-1 border-t">
      {APP_PAGES.map(({ to, label, Icon }) => (
        <ButtonLink
          key={to}
          to={to}
          variant="ghost"
          size="sm"
          className="flex-1 text-muted-foreground"
          activeProps={{ className: "bg-muted text-foreground" }}
        >
          <Icon data-icon="inline-start" />
          {t(label)}
        </ButtonLink>
      ))}
    </SidebarFooter>
  );
}
