import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { useDocumentTitle } from "~/hooks/use-document-title";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { sidebarSideAtom } from "~/store/atoms";

// The bar on top of every page: the title given as `children`, and the sidebar's button on the side the sidebar is on.
export function PageHeaderBar({ children }: React.PropsWithChildren) {
  const { t } = useTranslation();
  const isSidebarRight = useAtomValue(sidebarSideAtom) === "right";

  return (
    <header className="sticky top-safe-offset-0 z-40 mx-4 flex h-16 shrink-0 items-center gap-2 bg-background sticky-header-mask view-transition-header">
      <Tooltip>
        <TooltipTrigger
          render={
            <SidebarTrigger
              variant="outline"
              // Mirrored: its icon is a panel on the left.
              className={cn("size-9", isSidebarRight && "order-2 -scale-x-100")}
            />
          }
        />
        <TooltipContent>
          {t("sidebarToggle")}
          <TooltipShortcut>{SHORTCUT_LABELS.toggleSidebar}</TooltipShortcut>
        </TooltipContent>
      </Tooltip>
      <Separator
        orientation="vertical"
        className={cn(
          "data-vertical:h-6 data-vertical:self-center",
          isSidebarRight && "order-1 ml-auto",
        )}
      />
      {children}
    </header>
  );
}

// `children` go at the end of the bar.
export function PageHeader({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  useDocumentTitle(title);

  return (
    <PageHeaderBar>
      <h1 className="grow truncate text-3xl leading-tight font-extrabold">
        {title}
      </h1>
      {children}
    </PageHeaderBar>
  );
}
