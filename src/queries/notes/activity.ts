import { queryOptions } from "@tanstack/react-query";

import { activityApi } from "~/api/notes/activity";

export const activityQueryKeys = {
  all: () => ["activity"] as const,
  lists: () => [...activityQueryKeys.all(), "list"] as const,
} as const;

export function activityQueryOptions() {
  return queryOptions({
    queryKey: activityQueryKeys.lists(),
    queryFn: activityApi.list,
    // It changes with every save and every few seconds of use, and nothing invalidates it.
    staleTime: 0,
  });
}
