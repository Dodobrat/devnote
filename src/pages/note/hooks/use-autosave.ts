import { useEffect, useEffectEvent } from "react";

import { AUTOSAVE_DEBOUNCE_MS } from "~/constants/query";

// Saves once the user stops typing. The wait ends with the page, so it never saves into the note opened next.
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
    const timeout = setTimeout(save, AUTOSAVE_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [draft, enabled]);
}
