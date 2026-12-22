import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootLayout } from "~/pages/components/root-layout";
import { notesQueryOptions } from "~/queries/notes/notes";
import { tagsQueryOptions } from "~/queries/notes/tags";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    loader: ({ context: { queryClient } }) => {
      void queryClient
        .infiniteQuery(notesQueryOptions({ isPinned: 1 }))
        .catch(() => {});
      void queryClient
        .infiniteQuery(notesQueryOptions({ isPinned: 0 }))
        .catch(() => {});
      void queryClient.query(tagsQueryOptions()).catch(() => {});
    },
    component: RootLayout,
  },
);
