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
export const NOTE_LINK_DRAG_TYPE = "application/x-devnote-note-link";

// The title in a link, without the escapes it is stored with.
export function unescapeLinkTitle(title: string) {
  return title.replace(/\\(.)/g, "$1");
}

export function replaceLinksWithTitles(text: string) {
  return text.replace(NOTE_LINK, (_link, title: string) =>
    unescapeLinkTitle(title),
  );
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

// `getAddress` gives the new address of a note; a link to one without stays as it is.
export function replaceNoteLinkAddresses({
  text,
  getAddress,
}: {
  text: string;
  getAddress: (id: Note["id"]) => string | undefined;
}) {
  return text.replace(NOTE_LINK, (link, title: string, id: string) => {
    const address = getAddress(id);
    return address ? `[${title}](${address})` : link;
  });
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
      [...note.matchAll(NOTE_LINK)].some(([, , linkedId]) =>
        linkedIds.has(linkedId),
      ),
  );
}
