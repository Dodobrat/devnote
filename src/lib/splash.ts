import type { AnyRouter } from "@tanstack/react-router";

// Long enough for the cursor of the logo to flash once.
const SPLASH_MIN_VISIBLE_MS = 1000;

const LEAVE_ANIMATION = {
  duration: 700,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  fill: "forwards",
} as const satisfies KeyframeAnimationOptions;

async function leaveSplash(splash: HTMLElement) {
  splash.style.pointerEvents = "none";

  const logo = splash.querySelector("svg");
  const pageLogo = document.querySelector<SVGElement>("[data-splash-target]");
  const from = logo?.getBoundingClientRect();
  const to = pageLogo?.getBoundingClientRect();

  // On a phone the sidebar is not in the page, and a closed one is past the edge of the screen.
  if (
    !logo ||
    !pageLogo ||
    !from ||
    !to ||
    to.right <= 0 ||
    to.left >= innerWidth ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    await splash.animate({ opacity: [1, 0] }, LEAVE_ANIMATION).finished;
  } else {
    pageLogo.style.visibility = "hidden";
    // The backdrop is the splash's `::before`, so it fades while the logo stays.
    splash.animate(
      { opacity: [1, 0] },
      { ...LEAVE_ANIMATION, pseudoElement: "::before" },
    );
    await logo.animate(
      {
        transformOrigin: ["top left", "top left"],
        transform: [
          "none",
          `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`,
        ],
      },
      LEAVE_ANIMATION,
    ).finished;
    pageLogo.style.removeProperty("visibility");
  }
  splash.remove();
}

// The splash of index.html covers the page until the first route is on it, then its logo flies to the one of the sidebar.
export function leaveSplashAfterFirstRoute(router: AnyRouter) {
  const splash = document.getElementById("splash");
  if (!splash) return;

  const stopWaiting = router.subscribe("onResolved", () => {
    stopWaiting();
    // How long the cursor has been flashing. With reduced motion it does not, and there is nothing to wait for.
    const [cursorAnimation] = splash.getAnimations({ subtree: true });
    const visibleMs = Number(
      cursorAnimation?.currentTime ?? SPLASH_MIN_VISIBLE_MS,
    );
    setTimeout(
      () => void leaveSplash(splash),
      Math.max(0, SPLASH_MIN_VISIBLE_MS - visibleMs),
    );
  });
}
