import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "@tanstack/react-router";
import { useAtomValue } from "jotai";

import { AnimatedSuspense } from "~/components/animated-suspense";
import { SectionErrorBoundary } from "~/components/section-error-boundary";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "~/components/ui/sidebar";
import { notesSelectionAtom } from "~/store/atoms";

import { InstallButton } from "./install-button";
import { NotesSelectionFooter } from "./notes-selection-footer";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarLinks } from "./sidebar-links";
import { SidebarNotes, SidebarNotesSkeleton } from "./sidebar-notes";

export function AppSidebar() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const selection = useAtomValue(notesSelectionAtom);

  // On a phone the sidebar covers the page that was just opened.
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
        if (pathChanged) setOpenMobile(false);
      }),
    [router, setOpenMobile],
  );

  return (
    <Sidebar variant="floating">
      {/* On a phone the sidebar is a dialog, and closing it is the way to the content. */}
      {!isMobile && (
        <a
          href="#content"
          className="pointer-events-none absolute z-50 rounded-md bg-foreground p-2 text-background opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
        >
          {t("sidebarSkipToContent")}
        </a>
      )}
      <SidebarHeader>
        <SidebarBrand />
        <InstallButton />
      </SidebarHeader>
      <SidebarContent>
        <SidebarLinks />
        <SidebarSeparator className="mx-0" />
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<SidebarNotesSkeleton />}>
            <SidebarNotes />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </SidebarContent>
      {selection && <NotesSelectionFooter selection={selection} />}
      <SidebarRail />
    </Sidebar>
  );
}
