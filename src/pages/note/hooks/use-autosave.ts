import { useEffect, useEffectEvent } from "react";

import { AUTOSAVE_DEBOUNCE_MS } from "~/constants/query";

// Saves once the user stops typing, or goes to another window: the note can be open there too, and has to have this text before
// the user types in it. The wait ends with the page, so it never saves into the note opened next.
export function useAutosave({
  draft,
  enabled,
  onSave,
}: {
  draft: string;
  enabled: boolean;
  onSave: () => void;
}) {
  const save = useEffectEvent(onSave);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeout = setTimeout(save, AUTOSAVE_DEBOUNCE_MS);
    window.addEventListener(
      "blur",
      () => {
        clearTimeout(timeout);
        save();
      },
      { signal: controller.signal },
    );
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [draft, enabled]);
}
