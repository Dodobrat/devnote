import { useEffect, useEffectEvent } from "react";

// `onKeyDown` on the document while `enabled`, always the latest render's, so it reads current state without
// re-subscribing.
export function useDocumentKeyDown(
  onKeyDown: (event: KeyboardEvent) => void,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const handleKeyDown = useEffectEvent(onKeyDown);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    document.addEventListener("keydown", handleKeyDown, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [enabled]);
}
