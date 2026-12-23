import {
  getDatabase,
  writeInTransaction,
  type WriteTransaction,
} from "~/api/database";
import {
  PINNED_FOLDER_ID,
  ROOT_FOLDER_ID,
  TEMPLATES_FOLDER_ID,
} from "~/constants/folders";
import { StorageError } from "~/lib/errors";
import { createActivityDay, toActivityDate } from "~/lib/notes/activity-day";
import { renameNoteLinks } from "~/lib/notes/note-links";
import { matchesSearch } from "~/lib/notes/note-search";
import { getCopyTitle, getNoteTitle } from "~/lib/notes/note-title";
import { LAST_INDEX } from "~/lib/notes/note-tree";
import { uuid } from "~/lib/utils";
import { activityDaySchema } from "~/schemas/notes/activity";
import {
  type Note,
  noteSchema,
  type NoteUpdate,
  noteUpdateSchema,
} from "~/schemas/notes/notes";
import { trashedNoteSchema } from "~/schemas/notes/trash";

import { hasFolder } from "./folders";
import { byOrder, putInOrder, UNORDERED } from "./order";

type NotesTransaction = WriteTransaction<
  ["activity", "folders", "notes", "trash"]
>;

// This and the next two are also for the requests of the trash.
export const writeNotes = <Result>(
  write: (transaction: NotesTransaction) => Promise<Result>,
) => writeInTransaction(["activity", "folders", "notes", "trash"], write);

export const listInFolder = async (
  transaction: NotesTransaction,
  folderId: Note["folderId"],
) => {
  const notes = await transaction
    .objectStore("notes")
    .index("folderId")
    .getAll(folderId);
  return notes.sort(byOrder);
};

export const putNotesInOrder = (
  transaction: NotesTransaction,
  notes: readonly Note[],
) =>
  putInOrder({
    items: notes,
    put: (note) => transaction.objectStore("notes").put(noteSchema.parse(note)),
  });

const getOrThrow = async (transaction: NotesTransaction, id: Note["id"]) => {
  const note = await transaction.objectStore("notes").get(id);
  if (!note) throw new StorageError("errorStorageNoteNotFound");
  return note;
};

// Counts the note as one that was worked on today.
const recordActivity = async (
  transaction: NotesTransaction,
  id: Note["id"],
) => {
  const store = transaction.objectStore("activity");
  const date = toActivityDate(new Date());
  const day = (await store.get(date)) ?? createActivityDay(date);
  if (day.noteIds.includes(id)) return;
  await store.put(
    activityDaySchema.parse({ ...day, noteIds: [...day.noteIds, id] }),
  );
};

// Links have the title of their note, so a new title goes in all of them.
const renameLinksTo = async (transaction: NotesTransaction, note: Note) => {
  const notesStore = transaction.objectStore("notes");
  for (const other of await notesStore.getAll()) {
    const text = renameNoteLinks({ text: other.note, note });
    if (text !== other.note)
      await notesStore.put(noteSchema.parse({ ...other, note: text }));
  }
  // Those in the trash too, so they have the new title when they are restored.
  const trashStore = transaction.objectStore("trash");
  for (const other of await trashStore.getAll()) {
    const text = renameNoteLinks({ text: other.note, note });
    if (text !== other.note)
      await trashStore.put(trashedNoteSchema.parse({ ...other, note: text }));
  }
};

// `index` counts the notes in the new folder without the moved one.
const move = ({
  id,
  folderId,
  index,
}: Pick<Note, "id" | "folderId"> & { index: number }) =>
  writeNotes(async (transaction) => {
    const note = await getOrThrow(transaction, id);
    if (!(await hasFolder(transaction, folderId)))
      throw new StorageError("errorStorageFolderNotFound");

    const joinedNotes = await listInFolder(transaction, folderId);
    await putNotesInOrder(
      transaction,
      joinedNotes
        .filter((other) => other.id !== id)
        .toSpliced(index, 0, { ...note, folderId, order: UNORDERED }),
    );
    if (note.folderId !== folderId)
      await putNotesInOrder(
        transaction,
        await listInFolder(transaction, note.folderId),
      );
  });

export const notesApi = {
  // Every note; those in the same folder are in the user's order.
  list: async (): Promise<Note[]> => {
    const notes = await (await getDatabase()).getAll("notes");
    return noteSchema.array().parse(notes.sort(byOrder));
  },

  // Every note whose title has the text.
  searchByText: async (text: string): Promise<Note[]> => {
    const notes = await (await getDatabase()).getAll("notes");
    return noteSchema
      .array()
      .parse(
        notes
          .filter(({ title }) => matchesSearch({ name: title, search: text }))
          .sort(byOrder),
      );
  },

  get: async (id: Note["id"]): Promise<Note | null> => {
    const note = await (await getDatabase()).get("notes", id);
    return note ? noteSchema.parse(note) : null;
  },

  // A new note goes on top of the notes in its folder. If that folder is gone, the note is still saved, at the top level.
  create: ({
    note,
    folderId = ROOT_FOLDER_ID,
  }: Pick<Note, "note"> & Partial<Pick<Note, "folderId">>): Promise<Note> =>
    writeNotes(async (transaction) => {
      const now = new Date();
      const newNote = noteSchema.parse({
        id: uuid(),
        createdAt: now,
        updatedAt: null,
        title: getNoteTitle({ text: note, now }),
        order: 0,
        folderId: (await hasFolder(transaction, folderId))
          ? folderId
          : ROOT_FOLDER_ID,
        note,
        isLocked: false,
        icon: null,
        color: null,
      } satisfies Note);
      const otherNotes = await listInFolder(transaction, newNote.folderId);
      await transaction.objectStore("notes").add(newNote);
      await putNotesInOrder(transaction, [newNote, ...otherNotes]);
      await recordActivity(transaction, newNote.id);
      return newNote;
    }),

  // The copy goes right after the note.
  clone: (id: Note["id"]): Promise<Note> =>
    writeNotes(async (transaction) => {
      const note = await getOrThrow(transaction, id);
      const copy = noteSchema.parse({
        ...note,
        id: uuid(),
        createdAt: new Date(),
        updatedAt: null,
        title: getCopyTitle(note.title),
        order: UNORDERED,
      } satisfies Note);
      const notes = await listInFolder(transaction, note.folderId);
      const index = notes.findIndex((other) => other.id === id) + 1;
      await putNotesInOrder(transaction, notes.toSpliced(index, 0, copy));
      await recordActivity(transaction, copy.id);
      return copy;
    }),

  // A template is a note in the templates folder. This is a copy with the same title, so the note stays where it is.
  saveAsTemplate: (id: Note["id"]) =>
    writeNotes(async (transaction) => {
      const note = await getOrThrow(transaction, id);
      const template: Note = {
        ...note,
        id: uuid(),
        createdAt: new Date(),
        updatedAt: null,
        order: UNORDERED,
        folderId: TEMPLATES_FOLDER_ID,
      };
      await putNotesInOrder(transaction, [
        ...(await listInFolder(transaction, TEMPLATES_FOLDER_ID)),
        template,
      ]);
      await recordActivity(transaction, template.id);
    }),

  update: (update: NoteUpdate): Promise<Note> =>
    writeNotes(async (transaction) => {
      const changes = noteUpdateSchema.parse(update);
      const stored = await getOrThrow(transaction, changes.id);
      const note = noteSchema.parse({
        ...stored,
        ...changes,
        updatedAt: new Date(),
      });
      await transaction.objectStore("notes").put(note);
      if (note.title !== stored.title) await renameLinksTo(transaction, note);
      // Not a new icon or lock: that is no work on the note.
      if (note.title !== stored.title || note.note !== stored.note)
        await recordActivity(transaction, note.id);
      return note;
    }),

  move,

  // A pinned note goes last of the pinned ones, an unpinned one to the top of the top level.
  pin: (id: Note["id"]) =>
    move({ id, folderId: PINNED_FOLDER_ID, index: LAST_INDEX }),

  unpin: (id: Note["id"]) => move({ id, folderId: ROOT_FOLDER_ID, index: 0 }),

  // Moves the notes to the trash (`trashApi`). One that is already gone, deleted in another tab, does not keep the others
  // from being deleted.
  delete: (ids: readonly Note["id"][]) =>
    writeNotes(async (transaction) => {
      const deletedAt = new Date();
      const folderIds = new Set<Note["folderId"]>();
      for (const id of ids) {
        const note = await transaction.objectStore("notes").get(id);
        if (!note) continue;
        folderIds.add(note.folderId);
        await transaction
          .objectStore("trash")
          .put(trashedNoteSchema.parse({ ...note, deletedAt }));
        await transaction.objectStore("notes").delete(id);
      }
      for (const folderId of folderIds)
        await putNotesInOrder(
          transaction,
          await listInFolder(transaction, folderId),
        );
    }),
};
