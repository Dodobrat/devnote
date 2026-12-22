import { queryOptions } from "@tanstack/react-query";

import { tagsApi } from "~/api/notes/tags";

export const tagQueryKeys = {
  all: () => ["tags"] as const,
  lists: () => [...tagQueryKeys.all(), "list"] as const,
} as const;

export function tagsQueryOptions() {
  return queryOptions({
    queryKey: tagQueryKeys.lists(),
    queryFn: tagsApi.list,
  });
}
