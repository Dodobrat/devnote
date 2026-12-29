import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootLayout } from "~/pages/components/root-layout";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { deviceUnlockQueryOptions } from "~/queries/notes/note-lock";
import { notesQueryOptions } from "~/queries/notes/notes";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    loader: ({ context: { queryClient } }) => {
      void queryClient.query(foldersQueryOptions()).catch(() => {});
      void queryClient.query(notesQueryOptions()).catch(() => {});
      void queryClient.query(deviceUnlockQueryOptions()).catch(() => {});
    },
    component: RootLayout,
  },
);
