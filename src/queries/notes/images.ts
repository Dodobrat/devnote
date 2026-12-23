import { queryOptions } from "@tanstack/react-query";

import { imagesApi } from "~/api/notes/images";
import type { NoteImage } from "~/schemas/notes/images";

export const imageQueryKeys = {
  all: () => ["images"] as const,
  details: () => [...imageQueryKeys.all(), "detail"] as const,
  detail: (id: NoteImage["id"]) => [...imageQueryKeys.details(), id] as const,
} as const;

// `null` when there is no such image. A stored one never changes.
export function imageQueryOptions(id: NoteImage["id"]) {
  return queryOptions({
    queryKey: imageQueryKeys.detail(id),
    queryFn: () => imagesApi.get(id),
    staleTime: Infinity,
  });
}
