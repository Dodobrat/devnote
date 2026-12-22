import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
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

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {LINKS.map(({ to, label, Icon }) => (
            <SidebarMenuItem key={to}>
              <SidebarMenuButton
                render={<Link to={to} activeProps={{ "data-active": "" }} />}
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
