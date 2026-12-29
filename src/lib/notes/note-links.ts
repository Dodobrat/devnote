import type { Note } from "~/schemas/notes/notes";

// A link to a note as it is in the text: `[@Title](/note/<id>)`. The id is what counts, so a link survives a move. The path
// is not stored, it is worked out where the link is shown. The title is there for exported files, and for when the note is gone.
export const NOTE_LINK =
  /\[@((?:\\.|[^\\\]\n])*)\]\(\/note\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\)/g;

const NOTE_ADDRESS = /^\/note\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

export function getNoteId(address: string) {
  return NOTE_ADDRESS.exec(address)?.[1];
}

export function isNoteLink(text: string) {
  return text.search(NOTE_LINK) === 0;
}

export function createNoteLink({ id, title }: Pick<Note, "id" | "title">) {
  return `[@${title.replace(/[\\[\]]/g, "\\$&")}](/note/${id})`;
}

// What a drag of a note carries: the link, for the text it is dropped in.
const LINK_DRAG_TYPE = "application/x-devnote-note-link";
// Before the id of the note, which is in the type itself: until the drop, a browser tells only the types of what is dragged.
const ID_DRAG_TYPE = "application/x-devnote-note-id.";

export function setDraggedLink({
  data,
  id,
  link,
}: {
  data: DataTransfer;
  id: Note["id"];
  link: string;
}) {
  data.setData(LINK_DRAG_TYPE, link);
  data.setData(ID_DRAG_TYPE + id, id);
}

export function getDraggedNoteId(data: DataTransfer | null) {
  const type = data?.types.find((type) => type.startsWith(ID_DRAG_TYPE));
  return type?.slice(ID_DRAG_TYPE.length) ?? null;
}

// Only known at the drop.
export function getDroppedLink(data: DataTransfer | null) {
  return data?.getData(LINK_DRAG_TYPE) ?? "";
}

// The title in a link, without the escapes it is stored with.
export function unescapeLinkTitle(title: string) {
  return title.replace(/\\(.)/g, "$1");
}

export function replaceLinksWithTitles(text: string) {
  return text.replace(NOTE_LINK, (_link, title: string) =>
    unescapeLinkTitle(title),
  );
}

// The same for two texts that only differ in the titles of their links, which the app writes itself when a note is renamed.
export function removeLinkTitles(text: string) {
  return text.replace(NOTE_LINK, "[@](/note/$2)");
}

export function renameNoteLinks({
  text,
  note,
}: {
  text: string;
  note: Pick<Note, "id" | "title">;
}) {
  return text.replace(NOTE_LINK, (link, _title, id) =>
    id === note.id ? createNoteLink(note) : link,
  );
}

// The ids of the notes a text links to.
export function listLinkedIds(text: string) {
  return Array.from(text.matchAll(NOTE_LINK), ([, , id = ""]) => id);
}

// The notes with a link to one of these, without these themselves.
export function listLinkingNotes({
  notes,
  ids,
}: {
  notes: readonly Note[];
  ids: readonly Note["id"][];
}) {
  const linkedIds = new Set(ids);
  return notes.filter(
    ({ id, note }) =>
      !linkedIds.has(id) &&
      listLinkedIds(note).some((linkedId) => linkedIds.has(linkedId)),
  );
}
