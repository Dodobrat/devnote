import { useEffect } from "react";
import { flushSync } from "react-dom";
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
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { isSearchNotesKey } from "~/lib/keyboard";
import { notesSelectionAtom } from "~/store/atoms";

import { InstallButton } from "./install-button";
import { NotesSelectionFooter } from "./notes-selection-footer";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarLinks } from "./sidebar-links";
import {
  NOTES_SEARCH_ID,
  SidebarNotes,
  SidebarNotesSkeleton,
} from "./sidebar-notes";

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
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  const selection = useAtomValue(notesSelectionAtom);

  useDocumentKeyDown((event) => {
    const { target } = event;
    if (!isSearchNotesKey(event) || !(target instanceof Element)) return;
    if (isTyping(target) || isInOtherPopup(target)) return;
    event.preventDefault();
    // Rendered at once, so the field is there to get the focus.
    flushSync(() => {
      if (isMobile) setOpenMobile(true);
      else setOpen(true);
    });
    // In a microtask: on a phone the sidebar is a dialog, which moves a focus that is already in it to its first button.
    queueMicrotask(() => document.getElementById(NOTES_SEARCH_ID)?.focus());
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
