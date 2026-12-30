import { TanStackDevtools } from "@tanstack/react-devtools";
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools";
import { useHotkey } from "@tanstack/react-hotkeys";
import { HotkeysDevtoolsPanel } from "@tanstack/react-hotkeys-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { Toaster } from "~/components/ui/toast";
import { TooltipProvider } from "~/components/ui/tooltip";
import { APP_HOTKEYS } from "~/constants/keyboard";
import { TOOLTIP_DELAY_MS } from "~/constants/tooltip";
import { useBackupReminder } from "~/hooks/notes/use-backup-reminder";
import { useConnectivityToasts } from "~/hooks/use-connectivity-toasts";
import { useOtherWindows } from "~/hooks/use-other-windows";
import { useServiceWorkerPrompt } from "~/hooks/use-service-worker-prompt";
import { useApplyTheme } from "~/hooks/use-theme";
import { sidebarSideAtom, sidebarWidthAtom } from "~/store/atoms";

import { CommandPalette } from "./command-palette/command-palette";
import { AppSidebar } from "./sidebar/app-sidebar";

export function RootLayout() {
  const navigate = useNavigate();
  const sidebarWidth = useAtomValue(sidebarWidthAtom);
  const sidebarSide = useAtomValue(sidebarSideAtom);

  useApplyTheme();
  useConnectivityToasts();
  useServiceWorkerPrompt();
  useOtherWindows();
  useBackupReminder();
  useHotkey(APP_HOTKEYS.newNote, () => void navigate({ to: "/note/new" }));

  return (
    <>
      <TooltipProvider delay={TOOLTIP_DELAY_MS}>
        <SidebarProvider
          // Never more than half of a small screen, whatever it was set to on a big one.
          style={
            {
              "--sidebar-width": `min(${sidebarWidth}rem, 50vw)`,
            } as React.CSSProperties
          }
          className={cn(
            "min-h-(--screen-height)",
            // While it is resized the sidebar follows the pointer, without the animation it opens and closes with. `:has()` is on the
            // sidebar, not on this: here each line the editor draws made the browser style the whole page again, 100,000 elements
            // instead of 30,000 for a scroll through a long note.
            "[&>[data-slot=sidebar]:has([data-sidebar=rail]:active)>*]:transition-none",
            // Not another order in the document: the link that skips the sidebar stays the first one.
            sidebarSide === "right" && "flex-row-reverse",
          )}
        >
          <AppSidebar />
          <SidebarInset id="content" tabIndex={-1}>
            <Outlet />
          </SidebarInset>
          <CommandPalette />
        </SidebarProvider>
      </TooltipProvider>
      <Toaster />
      {/* Development only: `devtools()` in vite.config.ts takes it out of the production build. */}
      <TanStackDevtools
        config={{ hideUntilHover: true, position: "middle-left" }}
        plugins={[
          {
            name: "TanStack Router",
            render: <TanStackRouterDevtoolsPanel />,
            defaultOpen: true,
          },
          { name: "TanStack Query", render: <ReactQueryDevtoolsPanel /> },
          { name: "TanStack Form", render: <FormDevtoolsPanel /> },
          { name: "TanStack Hotkeys", render: <HotkeysDevtoolsPanel /> },
        ]}
      />
    </>
  );
}
