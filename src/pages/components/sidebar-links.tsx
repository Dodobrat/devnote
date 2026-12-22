import { useTranslation } from "react-i18next";
import { Link, useMatchRoute } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";

import { APP_PAGES } from "./app-pages";

const LINKS = [
  { to: "/note/new", label: "navNewNote", Icon: PlusIcon },
  ...APP_PAGES,
] as const;

export function SidebarLinks() {
  const { t } = useTranslation();
  const matchRoute = useMatchRoute();

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {LINKS.map(({ to, label, Icon }) => (
            <SidebarMenuItem key={to}>
              <SidebarMenuButton
                isActive={Boolean(matchRoute({ to }))}
                render={<Link to={to} />}
              >
                <Icon />
                <span>{t(label)}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
