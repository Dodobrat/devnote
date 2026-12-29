import { queryOptions } from "@tanstack/react-query";

import { canUnlockWithDevice } from "~/lib/notes/note-lock";

// Whether notes can be locked here.
export function deviceUnlockQueryOptions() {
  return queryOptions({
    queryKey: ["deviceUnlock"],
    queryFn: canUnlockWithDevice,
    staleTime: Infinity,
    // Kept while no menu is open, so the action to lock a note is there as soon as one opens.
    gcTime: Infinity,
  });
}
