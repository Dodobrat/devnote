import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { Provider as JotaiProvider } from "jotai";

import { requestPersistentStorage } from "~/api/database";
import { imagesApi } from "~/api/notes/images";
import { trashApi } from "~/api/notes/trash";
import { RouteError } from "~/components/route/error";
import { RouteNotFound } from "~/components/route/not-found";
import { DEFAULT_STALE_TIME } from "~/constants/query";
import { recordTimeInApp } from "~/lib/record-time";
import { leaveSplashAfterFirstRoute } from "~/lib/splash";
import { installPromptAtom, jotaiStore } from "~/store/atoms";

import { routeTree } from "./routeTree.gen";

import "~/locales/i18n";
import "~/lib/zod-error-map";

import "~/styles/index.css";

// The browser offers to install while the page loads, before the button that uses the offer is on the screen.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  jotaiStore.set(installPromptAtom, event);
});
window.addEventListener("appinstalled", () => {
  jotaiStore.set(installPromptAtom, null);
});

// `networkMode`: the data is in this browser. By default a query or mutation started offline waits for the network.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      staleTime: DEFAULT_STALE_TIME,
      networkMode: "always",
    },
    mutations: { networkMode: "always" },
  },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // TanStack Query decides what is fresh, also for a preload.
  defaultPreloadStaleTime: 0,
  // How long a route waits before it shows its pending component, and how long that component then stays up at least.
  defaultPendingMs: 200,
  defaultPendingMinMs: 200,
  defaultStructuralSharing: true,
  defaultErrorComponent: RouteError,
  defaultNotFoundComponent: RouteNotFound,
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Only the live site is measured: not a preview deployment, and not a production build opened on localhost.
const MEASURED_HOSTNAME = "devnote-nine.vercel.app";

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("index.html has no #app element");

if (import.meta.env.DEV) {
  const { seedNotes } = await import("~/lib/notes/seed-notes");
  // The app reports by itself when the database does not open.
  await seedNotes().catch(console.error);
}

// Not awaited: nothing on the screen depends on them, and they run again the next time.
void requestPersistentStorage().catch(console.error);
void trashApi.deleteExpired().catch(console.error);
void imagesApi.deleteUnused().catch(console.error);
recordTimeInApp();

if (window.location.hostname === MEASURED_HOSTNAME) {
  void import("@vercel/speed-insights")
    .then(({ injectSpeedInsights }) => injectSpeedInsights())
    .catch(console.error);
}

leaveSplashAfterFirstRoute(router);

createRoot(rootElement).render(
  <StrictMode>
    <JotaiProvider store={jotaiStore}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </JotaiProvider>
  </StrictMode>,
);
