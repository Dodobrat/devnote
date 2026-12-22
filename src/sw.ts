import { clientsClaim } from "workbox-core";
import {
  cleanupOutdatedCaches,
  matchPrecache,
  precacheAndRoute,
  type PrecacheEntry,
} from "workbox-precaching";
import { registerRoute } from "workbox-routing";

// The app compiles with the DOM lib, which clashes with the WebWorker lib, so only what is used here is typed.
declare const self: {
  __WB_MANIFEST: PrecacheEntry[];
  skipWaiting: () => Promise<void>;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<{ type?: string }>) => void,
  ) => void;
};

// Page loads always try the network first, so a reload serves the newest version. The precached shell is only
// the offline fallback. Registered before `precacheAndRoute`, whose route would answer `/` from the cache.
registerRoute(
  ({ request }) => request.mode === "navigate",
  async ({ request }) => {
    try {
      return await fetch(request);
    } catch {
      return (await matchPrecache("index.html")) ?? Response.error();
    }
  },
);

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

// The message vite-plugin-pwa's `updateServiceWorker` posts to the waiting worker.
const SKIP_WAITING_MESSAGE_TYPE = "SKIP_WAITING";

// A new worker waits for the user to accept the update (the toast), see `useServiceWorkerPrompt`.
self.addEventListener("message", ({ data }) => {
  if (data?.type === SKIP_WAITING_MESSAGE_TYPE) void self.skipWaiting();
});
