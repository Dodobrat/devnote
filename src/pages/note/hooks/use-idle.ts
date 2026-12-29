import { useEffect, useEffectEvent } from "react";

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
] as const satisfies readonly (keyof DocumentEventMap)[];

// Calls `onIdle` once the user has done nothing for `idleMs`.
export function useIdle({
  enabled,
  idleMs,
  onIdle,
}: {
  enabled: boolean;
  idleMs: number;
  onIdle: () => void;
}) {
  const handleIdle = useEffectEvent(onIdle);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timeout: number | undefined;
    const restart = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        // Not under an open dialog: a drawing that is not saved yet would be lost with the editor it is in. A toast has the same
        // role, and can stay for as long as the user leaves it.
        if (document.querySelector("[role=dialog]:not([data-slot=toast])"))
          restart();
        else handleIdle();
      }, idleMs);
    };
    // Captured: a drawing keeps its keys from the document, and a scroll does not bubble.
    for (const type of ACTIVITY_EVENTS)
      document.addEventListener(type, restart, {
        signal: controller.signal,
        capture: true,
        passive: true,
      });
    restart();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [enabled, idleMs]);
}
