import {
  type InfiniteData,
  infiniteQueryOptions,
  queryOptions,
} from "@tanstack/react-query";

import { notesApi } from "~/api/notes/notes";
import type { Note, NotesPage } from "~/schemas/notes/notes";

type NotesFilter = Pick<Note, "isPinned">;

export const noteQueryKeys = {
  all: () => ["notes"] as const,
  lists: () => [...noteQueryKeys.all(), "list"] as const,
  list: (filter: NotesFilter) => [...noteQueryKeys.lists(), filter] as const,
  searches: () => [...noteQueryKeys.all(), "search"] as const,
  search: (text: string) => [...noteQueryKeys.searches(), text] as const,
  details: () => [...noteQueryKeys.all(), "detail"] as const,
  detail: (id: Note["id"]) => [...noteQueryKeys.details(), id] as const,
} as const;

const selectNotes = (data: InfiniteData<NotesPage>) =>
  data.pages.flatMap(({ notes }) => notes);

export function notesQueryOptions({ isPinned }: NotesFilter) {
  return infiniteQueryOptions({
    queryKey: noteQueryKeys.list({ isPinned }),
    queryFn: ({ pageParam }) =>
      notesApi.search({ isPinned, cursor: pageParam }),
    initialPageParam: 0,
    getNextPageParam: ({ nextCursor }) => nextCursor,
    select: selectNotes,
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
