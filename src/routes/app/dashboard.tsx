import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "~/pages/app/dashboard/components/dashboard-page";
import { activityQueryOptions } from "~/queries/notes/activity";

export const Route = createFileRoute("/app/dashboard")({
  loader: ({ context: { queryClient } }) => {
    void queryClient.query(activityQueryOptions()).catch(() => {});
  },
  component: DashboardPage,
});
