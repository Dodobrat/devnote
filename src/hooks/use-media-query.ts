import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (callback) => {
      const mq = window.matchMedia(query);
      const controller = new AbortController();
      mq.addEventListener("change", callback, { signal: controller.signal });
      return () => controller.abort();
    },
    () => window.matchMedia(query).matches,
  );
}
