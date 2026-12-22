import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootLayout } from "~/pages/components/root-layout";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    loader: ({ context: { queryClient } }) => {
      void queryClient.query(foldersQueryOptions()).catch(() => {});
      void queryClient.query(notesQueryOptions()).catch(() => {});
    },
    component: RootLayout,
  },
);
