import { queryOptions } from "@tanstack/react-query";

import { notesApi } from "~/api/notes/notes";
import type { Note } from "~/schemas/notes/notes";

export const noteQueryKeys = {
  all: () => ["notes"] as const,
  lists: () => [...noteQueryKeys.all(), "list"] as const,
  searches: () => [...noteQueryKeys.all(), "search"] as const,
  search: (text: string) => [...noteQueryKeys.searches(), text] as const,
  details: () => [...noteQueryKeys.all(), "detail"] as const,
  detail: (id: Note["id"]) => [...noteQueryKeys.details(), id] as const,
} as const;

export function notesQueryOptions() {
  return queryOptions({
    queryKey: noteQueryKeys.lists(),
    queryFn: notesApi.list,
  });
}

export function noteSearchQueryOptions(text: string) {
  return queryOptions({
    queryKey: noteQueryKeys.search(text),
    queryFn: () => notesApi.searchByText(text),
  });
}

// `null` when there is no such note: a link to one that was deleted.
export function noteQueryOptions(id: Note["id"]) {
  return queryOptions({
    queryKey: noteQueryKeys.detail(id),
    queryFn: () => notesApi.get(id),
  });
}
