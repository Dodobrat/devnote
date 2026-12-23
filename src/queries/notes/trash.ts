import { queryOptions } from "@tanstack/react-query";

import { trashApi } from "~/api/notes/trash";

export const trashQueryKeys = {
  all: () => ["trash"] as const,
  lists: () => [...trashQueryKeys.all(), "list"] as const,
} as const;

export function trashQueryOptions() {
  return queryOptions({
    queryKey: trashQueryKeys.lists(),
    queryFn: trashApi.list,
  });
}
