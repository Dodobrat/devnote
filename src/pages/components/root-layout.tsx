import { Outlet, useNavigate } from "@tanstack/react-router";
import { useAtom } from "jotai";

import { Devtools } from "~/components/devtools";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { Toaster } from "~/components/ui/toast";
import { TooltipProvider } from "~/components/ui/tooltip";
import { ThemeProvider } from "~/context/theme";
import { useConnectivityToasts } from "~/hooks/use-connectivity-toasts";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useServiceWorkerPrompt } from "~/hooks/use-service-worker-prompt";
import { useSplashScreen } from "~/hooks/use-splash-screen";
import { isNewNoteKey } from "~/lib/keyboard";
import { sidebarOpenAtom } from "~/store/atoms";

import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";

export function RootLayout() {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useAtom(sidebarOpenAtom);

  useSplashScreen();
  useConnectivityToasts();
  useServiceWorkerPrompt();
  useDocumentKeyDown((event) => {
    if (!isNewNoteKey(event)) return;
    event.preventDefault();
    void navigate({ to: "/note/new" });
  });

  return (
    <ThemeProvider>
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
      <Devtools />
    </ThemeProvider>
  );
}
