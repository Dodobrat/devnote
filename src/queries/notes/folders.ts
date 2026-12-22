import { queryOptions } from "@tanstack/react-query";

import { foldersApi } from "~/api/notes/folders";

export const folderQueryKeys = {
  all: () => ["folders"] as const,
  lists: () => [...folderQueryKeys.all(), "list"] as const,
} as const;

export function foldersQueryOptions() {
  return queryOptions({
    queryKey: folderQueryKeys.lists(),
    queryFn: foldersApi.list,
  });
}
