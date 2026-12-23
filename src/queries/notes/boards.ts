import { queryOptions } from "@tanstack/react-query";

import { loadBoard } from "~/lib/notes/boards";
import type { NoteImage } from "~/schemas/notes/images";

export const boardQueryKeys = {
  all: () => ["boards"] as const,
  details: () => [...boardQueryKeys.all(), "detail"] as const,
  detail: (id: NoteImage["id"] | null) =>
    [...boardQueryKeys.details(), id] as const,
} as const;

// `null` is a new drawing. A stored one never changes, as an edited one is a new image.
export function boardQueryOptions(id: NoteImage["id"] | null) {
  return queryOptions({
    queryKey: boardQueryKeys.detail(id),
    queryFn: () => loadBoard(id),
    staleTime: Infinity,
  });
}
