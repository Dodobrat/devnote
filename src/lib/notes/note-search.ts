import type { Note } from "~/schemas/notes/notes";

const TAG_SEARCH_PREFIX = "tag:";

export function getTagSearch(tag: string) {
  return `${TAG_SEARCH_PREFIX}${tag}`;
}

export function isTagSearch(text: string) {
  return text.toLowerCase().startsWith(TAG_SEARCH_PREFIX);
}

export function matchesNoteSearch({
  note,
  text,
}: {
  note: Pick<Note, "title" | "tags">;
  text: string;
}) {
  const search = text.toLowerCase();
  if (!isTagSearch(search)) return note.title.toLowerCase().includes(search);

  const tagSearch = search.slice(TAG_SEARCH_PREFIX.length).trim();
  return note.tags.some((tag) => tag.toLowerCase().includes(tagSearch));
}
