import { useEffect, useEffectEvent } from "react";

// `onKeyDown` on the document, always the latest render's, so it reads current state without re-subscribing.
export function useDocumentKeyDown(onKeyDown: (event: KeyboardEvent) => void) {
  const handleKeyDown = useEffectEvent(onKeyDown);

  useEffect(() => {
    const controller = new AbortController();
    document.addEventListener("keydown", handleKeyDown, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, []);
}
