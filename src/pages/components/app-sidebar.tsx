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
  useSidebar,
} from "~/components/ui/sidebar";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { isSearchNotesKey } from "~/lib/keyboard";
import { notesSelectionAtom, sidebarSideAtom } from "~/store/atoms";

import { InstallButton } from "./install-button";
import { NewNoteLink } from "./new-note-link";
import { NotesSelectionFooter } from "./notes-selection-footer";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarLinks } from "./sidebar-links";
import {
  NOTES_SEARCH_ID,
  SidebarNotes,
  SidebarNotesSkeleton,
} from "./sidebar-notes";
import { SidebarResizeRail } from "./sidebar-resize-rail";
import { useFocusNotesSearch } from "./use-focus-notes-search";

const isTyping = (target: Element) =>
  target.matches("input, textarea, select") ||
  (target instanceof HTMLElement && target.isContentEditable);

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

  useDocumentKeyDown((event) => {
    const { target } = event;
    if (!isSearchNotesKey(event) || !(target instanceof Element)) return;
    if (isTyping(target) || isInOtherPopup(target)) return;
    event.preventDefault();
    focusNotesSearch();
  });

  // On a phone the sidebar covers the page that was just opened.
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
        if (pathChanged) setOpenMobile(false);
      }),
    [router, setOpenMobile],
  );

  return (
    <Sidebar variant="floating" side={side}>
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
        <div className="flex items-center gap-2">
          <SidebarBrand />
          <NewNoteLink />
        </div>
        <InstallButton />
      </SidebarHeader>
      <SidebarContent>
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<SidebarNotesSkeleton />}>
            <SidebarNotes />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </SidebarContent>
      {selection && <NotesSelectionFooter selection={selection} />}
      <SidebarLinks />
      <SidebarResizeRail />
    </Sidebar>
  );
}
