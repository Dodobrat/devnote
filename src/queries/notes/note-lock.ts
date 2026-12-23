import { queryOptions } from "@tanstack/react-query";

import { canUnlockWithDevice } from "~/lib/notes/note-lock";

// Whether notes can be locked here.
export function deviceUnlockQueryOptions() {
  return queryOptions({
    queryKey: ["deviceUnlock"],
    queryFn: canUnlockWithDevice,
    staleTime: Infinity,
  });
}
