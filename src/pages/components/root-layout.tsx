import { TanStackDevtools } from "@tanstack/react-devtools";
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { Toaster } from "~/components/ui/toast";
import { TooltipProvider } from "~/components/ui/tooltip";
import { useConnectivityToasts } from "~/hooks/use-connectivity-toasts";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useServiceWorkerPrompt } from "~/hooks/use-service-worker-prompt";
import { useApplyTheme } from "~/hooks/use-theme";
import { isNewNoteKey } from "~/lib/keyboard";

import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";

// Once one tooltip has shown, the next one shows at once.
const TOOLTIP_DELAY_MS = 500;

export function RootLayout() {
  const navigate = useNavigate();

  useApplyTheme();
  useConnectivityToasts();
  useServiceWorkerPrompt();
  useDocumentKeyDown((event) => {
    if (!isNewNoteKey(event)) return;
    event.preventDefault();
    void navigate({ to: "/note/new" });
  });

  return (
    <>
      <TooltipProvider delay={TOOLTIP_DELAY_MS}>
        <SidebarProvider>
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
        ]}
      />
    </>
  );
}
