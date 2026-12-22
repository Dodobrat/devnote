import { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";

import { RouteError } from "~/components/route/error";
import { RouteNotFound } from "~/components/route/not-found";
import { DEFAULT_STALE_TIME } from "~/constants/query";
import { ROUTE_PENDING_MIN_MS, ROUTE_PENDING_MS } from "~/constants/router";

import { routeTree } from "../routeTree.gen";

// `networkMode`: the data is in this browser. By default a query or mutation started offline waits for the network.
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 0,
        staleTime: DEFAULT_STALE_TIME,
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });
}

export function createAppRouter({
  queryClient,
  history,
}: {
  queryClient: QueryClient;
  history?: RouterHistory;
}) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: "intent",
    // TanStack Query decides what is fresh, also for a preload.
    defaultPreloadStaleTime: 0,
    defaultPendingMs: ROUTE_PENDING_MS,
    defaultPendingMinMs: ROUTE_PENDING_MIN_MS,
    defaultStructuralSharing: true,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }

  interface HistoryState {
    // Where the editor puts the cursor, when the note was just created from what is on the screen.
    cursorPosition?: number;
  }
}
