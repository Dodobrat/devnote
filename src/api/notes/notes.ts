import {
  getDatabase,
  writeInTransaction,
  type WriteTransaction,
} from "~/api/database";
import { NOTES_PAGE_SIZE } from "~/constants/query";
import { StorageError } from "~/lib/errors";
import { matchesNoteSearch } from "~/lib/notes/note-search";
import { getNoteTitle } from "~/lib/notes/note-title";
import { uuid } from "~/lib/utils";
import {
  type Note,
  noteSchema,
  type NotesPage,
  notesPageSchema,
  type NoteUpdate,
  noteUpdateSchema,
} from "~/schemas/notes/notes";

type NotesTransaction = WriteTransaction<["notes"]>;

const byOrder = (a: Note, b: Note) => a.order - b.order;

const listGroup = async (
  transaction: NotesTransaction,
  isPinned: Note["isPinned"],
) => {
  const notes = await transaction
    .objectStore("notes")
    .index("isPinned")
    .getAll(isPinned);
  return notes.sort(byOrder);
};

// Pinned and unpinned notes are each numbered from 0, without gaps.
const putInOrder = async (
  transaction: NotesTransaction,
  notes: readonly Note[],
) => {
  const store = transaction.objectStore("notes");
  for (const [order, note] of notes.entries())
    if (note.order !== order)
      await store.put(noteSchema.parse({ ...note, order }));
};

const getOrThrow = async (transaction: NotesTransaction, id: Note["id"]) => {
  const note = await transaction.objectStore("notes").get(id);
  if (!note) throw new StorageError("errorStorageNoteNotFound");
  return note;
};

const setPinned = ({ id, isPinned }: Pick<Note, "id" | "isPinned">) =>
  writeInTransaction(["notes"], async (transaction) => {
    const note = await getOrThrow(transaction, id);
    if (note.isPinned === isPinned) return;

    const leftNotes = await listGroup(transaction, note.isPinned);
    const joinedNotes = await listGroup(transaction, isPinned);
    // `order` is one no position has, so the moved note is always written.
    const movedNote = { ...note, isPinned, order: -1 };

    await putInOrder(
      transaction,
      leftNotes.filter((other) => other.id !== id),
    );
    // A pinned note goes last, an unpinned one back on top.
    await putInOrder(
      transaction,
      isPinned ? [...joinedNotes, movedNote] : [movedNote, ...joinedNotes],
    );
  });

export const notesApi = {
  // One page of the pinned or the unpinned notes, in the user's order.
  search: async ({
    isPinned,
    cursor,
  }: Pick<Note, "isPinned"> & { cursor: number }): Promise<NotesPage> => {
    const notes = await (
      await getDatabase()
    ).getAllFromIndex("notes", "isPinned", isPinned);
    const nextCursor = cursor + NOTES_PAGE_SIZE;
    return notesPageSchema.parse({
      notes: notes.sort(byOrder).slice(cursor, nextCursor),
      nextCursor: nextCursor < notes.length ? nextCursor : null,
    });
  },

  // Every note whose title has the text, or a tag that has it after `tag:`.
  searchByText: async (text: string): Promise<Note[]> => {
    const notes = await (await getDatabase()).getAll("notes");
    return noteSchema
      .array()
      .parse(
        notes.filter((note) => matchesNoteSearch({ note, text })).sort(byOrder),
      );
  },

  get: async (id: Note["id"]): Promise<Note | null> => {
    const note = await (await getDatabase()).get("notes", id);
    return note ? noteSchema.parse(note) : null;
  },

  // A new note goes on top of the unpinned ones.
  create: ({ note }: Pick<Note, "note">): Promise<Note> =>
    writeInTransaction(["notes"], async (transaction) => {
      const now = new Date();
      const newNote = noteSchema.parse({
        id: uuid(),
        createdAt: now,
        updatedAt: null,
        title: getNoteTitle({ text: note, now }),
        order: 0,
        isPinned: 0,
        isProtected: 0,
        note,
        tags: [],
      } satisfies Note);
      const unpinnedNotes = await listGroup(transaction, 0);
      await transaction.objectStore("notes").add(newNote);
      await putInOrder(transaction, [newNote, ...unpinnedNotes]);
      return newNote;
    }),

  update: (update: NoteUpdate): Promise<Note> =>
    writeInTransaction(["notes"], async (transaction) => {
      const changes = noteUpdateSchema.parse(update);
      const note = noteSchema.parse({
        ...(await getOrThrow(transaction, changes.id)),
        ...changes,
        updatedAt: new Date(),
      });
      await transaction.objectStore("notes").put(note);
      return note;
    }),

  pin: (id: Note["id"]) => setPinned({ id, isPinned: 1 }),

  unpin: (id: Note["id"]) => setPinned({ id, isPinned: 0 }),

  // No screen uses it while the drag and drop of the notes list is being reworked.
  reorder: ({
    ids,
    isPinned,
  }: Pick<Note, "isPinned"> & { ids: readonly Note["id"][] }) =>
    writeInTransaction(["notes"], async (transaction) => {
      const notes = await listGroup(transaction, isPinned);
      const moved = ids.flatMap(
        (id) => notes.find((note) => note.id === id) ?? [],
      );
      const rest = notes.filter((note) => !ids.includes(note.id));
      await putInOrder(transaction, [...moved, ...rest]);
    }),

  delete: (ids: readonly Note["id"][]) =>
    writeInTransaction(["notes"], async (transaction) => {
      for (const id of ids) {
        await getOrThrow(transaction, id);
        await transaction.objectStore("notes").delete(id);
      }
      await putInOrder(transaction, await listGroup(transaction, 1));
      await putInOrder(transaction, await listGroup(transaction, 0));
    }),
};
