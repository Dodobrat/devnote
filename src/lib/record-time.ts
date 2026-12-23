import { activityApi } from "~/api/notes/activity";

const TICK_SECONDS = 10;
// Long enough to read without a touch of the mouse, short enough to leave out a window that was only left open.
const IDLE_MS = 2 * 60_000;

const INPUT_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
] as const satisfies readonly (keyof DocumentEventMap)[];

// Counts how long the app is used, for as long as the page is open. Whole ticks instead of the time between two dates: a device
// that sleeps adds nothing. Of several tabs only the one with the focus counts.
export function recordTimeInApp() {
  let lastInputAt = Date.now();
  // Captured: a drawing keeps its keys from the document, and a scroll does not bubble.
  for (const type of INPUT_EVENTS)
    document.addEventListener(type, () => (lastInputAt = Date.now()), {
      capture: true,
      passive: true,
    });
  window.setInterval(() => {
    if (!document.hasFocus() || Date.now() - lastInputAt > IDLE_MS) return;
    activityApi.addTime(TICK_SECONDS).catch(console.error);
  }, TICK_SECONDS * 1000);
}
