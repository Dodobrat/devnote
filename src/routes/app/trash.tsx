import { createFileRoute } from "@tanstack/react-router";

import { TrashPage } from "~/pages/app/trash/components/trash-page";
import { trashQueryOptions } from "~/queries/notes/trash";

export const Route = createFileRoute("/app/trash")({
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(trashQueryOptions()).catch(() => {});
  },
  component: TrashPage,
});
