import { TanStackDevtools } from "@tanstack/react-devtools";
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useAtom } from "jotai";

import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { Toaster } from "~/components/ui/toast";
import { TooltipProvider } from "~/components/ui/tooltip";
import { useConnectivityToasts } from "~/hooks/use-connectivity-toasts";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useServiceWorkerPrompt } from "~/hooks/use-service-worker-prompt";
import { useApplyTheme } from "~/hooks/use-theme";
import { isNewNoteKey } from "~/lib/keyboard";
import { sidebarOpenAtom } from "~/store/atoms";

import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";

export function RootLayout() {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useAtom(sidebarOpenAtom);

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
      <TooltipProvider>
        <SidebarProvider open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
          <AppSidebar />
          <SidebarInset id="content" tabIndex={-1}>
            <Outlet />
          </SidebarInset>
        </SidebarProvider>
        <CommandPalette />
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
