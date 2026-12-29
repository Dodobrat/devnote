import { createFileRoute } from "@tanstack/react-router";

import { MapPage } from "~/pages/app/map/components/map-page";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

export const Route = createFileRoute("/app/map")({
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(notesQueryOptions()).catch(() => {});
    void queryClient.query(foldersQueryOptions()).catch(() => {});
  },
  component: MapPage,
});
