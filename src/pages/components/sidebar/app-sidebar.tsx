import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useRouter } from "@tanstack/react-router";
import { useAtomValue, useSetAtom } from "jotai";

import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  useSidebar,
} from "~/components/ui/sidebar";
import { APP_HOTKEYS } from "~/constants/keyboard";
import {
  notesSelectionAtom,
  sidebarSideAtom,
  zenModeAtom,
} from "~/store/atoms";

import { InstallButton } from "./install-button";
import { NotesSelectionFooter } from "./notes-selection-footer";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarNotes, SidebarNotesSkeleton } from "./sidebar-notes";
import { SidebarResizeRail } from "./sidebar-resize-rail";
import { SidebarSettingsLink } from "./sidebar-settings-link";
import { NOTES_SEARCH_ID, useFocusNotesSearch } from "./use-focus-notes-search";

// An open dialog or menu keeps its keys, unless it is the one the search is in: the sidebar on a phone.
const isInOtherPopup = (target: Element) => {
  const popup = target.closest(
    '[role="dialog"], [role="alertdialog"], [role="menu"]',
  );
  return (
    popup !== null && !popup.contains(document.getElementById(NOTES_SEARCH_ID))
  );
};

export function AppSidebar() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const focusNotesSearch = useFocusNotesSearch();
  const selection = useAtomValue(notesSelectionAtom);
  const side = useAtomValue(sidebarSideAtom);
  const setIsZenMode = useSetAtom(zenModeAtom);

  useHotkey(
    APP_HOTKEYS.searchNotes,
    (event) => {
      if (event.target instanceof Element && isInOtherPopup(event.target))
        return;
      event.preventDefault();
      focusNotesSearch();
    },
    // Only once it is known that the key is not for a popup.
    { preventDefault: false },
  );

  // On a phone the sidebar covers the page that was just opened.
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
        if (pathChanged) setOpenMobile(false);
      }),
    [router, setOpenMobile],
  );

  // Zen mode goes from note to note, and ends on any other page.
  useEffect(
    () =>
      router.subscribe("onResolved", ({ toLocation }) => {
        if (!toLocation.pathname.startsWith("/note/")) setIsZenMode(false);
      }),
    [router, setIsZenMode],
  );

  return (
    <Sidebar variant="floating" side={side} className="h-(--screen-height)">
      {/* On a phone the sidebar is a dialog, and closing it is the way to the content. */}
      {!isMobile && (
        <a
          href="#content"
          className="pointer-events-none absolute z-50 rounded-md bg-foreground p-2 text-background opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
        >
          {t("sidebarSkipToContent")}
        </a>
      )}
      <SidebarHeader className="border-b">
        <div className="flex items-center gap-1">
          <SidebarBrand />
          <SidebarSettingsLink />
        </div>
        <InstallButton />
      </SidebarHeader>
      <SidebarContent className="scroll-fade-y scroll-py-10 gap-0 not-supports-[animation-timeline:scroll()]:mask-none">
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<SidebarNotesSkeleton />}>
            <SidebarNotes />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </SidebarContent>
      {selection && <NotesSelectionFooter selection={selection} />}
      <SidebarResizeRail />
    </Sidebar>
  );
}
