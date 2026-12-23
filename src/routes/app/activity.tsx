import { createFileRoute } from "@tanstack/react-router";

import { ActivityPage } from "~/pages/app/activity/components/activity-page";
import { activityQueryOptions } from "~/queries/notes/activity";
import { trashQueryOptions } from "~/queries/notes/trash";

export const Route = createFileRoute("/app/activity")({
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(activityQueryOptions()).catch(() => {});
    void queryClient.query(trashQueryOptions()).catch(() => {});
  },
  component: ActivityPage,
});
