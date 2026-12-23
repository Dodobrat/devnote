import { queryOptions } from "@tanstack/react-query";

import { mirrorApi } from "~/api/notes/mirror";

export const mirrorQueryKeys = {
  all: () => ["mirror"] as const,
  status: () => [...mirrorQueryKeys.all(), "status"] as const,
} as const;

export function mirrorStatusQueryOptions() {
  return queryOptions({
    queryKey: mirrorQueryKeys.status(),
    queryFn: mirrorApi.getStatus,
  });
}
