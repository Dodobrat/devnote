import { flushSync } from "react-dom";

import { NOTES_SEARCH_ID } from "./sidebar-notes";
import { useOpenSidebar } from "./use-open-sidebar";

export function useFocusNotesSearch() {
  const openSidebar = useOpenSidebar();

  return () => {
    // Rendered at once, so the field is there to get the focus.
    flushSync(openSidebar);
    // In a microtask: on a phone the sidebar is a dialog, which moves a focus that is already in it to its first button.
    queueMicrotask(() => document.getElementById(NOTES_SEARCH_ID)?.focus());
  };
}
