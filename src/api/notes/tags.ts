import {
  getDatabase,
  writeInTransaction,
  type WriteTransaction,
} from "~/api/database";
import { StorageError } from "~/lib/errors";
import { type Note, noteSchema } from "~/schemas/notes/notes";

type NoteTag = { noteId: Note["id"]; tag: string };

const putTags = (
  transaction: WriteTransaction<["tags", "notes"]>,
  note: Note,
  tags: string[],
) =>
  transaction
    .objectStore("notes")
    .put(noteSchema.parse({ ...note, tags, updatedAt: new Date() }));

export const tagsApi = {
  list: async () => (await getDatabase()).getAllKeys("tags"),

  create: (name: string) =>
    writeInTransaction(["tags"], async (transaction) => {
      const store = transaction.objectStore("tags");
      if (await store.get(name))
        throw new StorageError("errorStorageTagExists");
      await store.add({ name });
    }),

  assign: ({ noteId, tag }: NoteTag) =>
    writeInTransaction(["tags", "notes"], async (transaction) => {
      if (!(await transaction.objectStore("tags").get(tag)))
        throw new StorageError("errorStorageTagNotFound");
      const note = await transaction.objectStore("notes").get(noteId);
      if (!note) throw new StorageError("errorStorageNoteNotFound");
      if (!note.tags.includes(tag))
        await putTags(transaction, note, [...note.tags, tag]);
    }),

  unassign: ({ noteId, tag }: NoteTag) =>
    writeInTransaction(["tags", "notes"], async (transaction) => {
      const note = await transaction.objectStore("notes").get(noteId);
      if (!note) throw new StorageError("errorStorageNoteNotFound");
      if (note.tags.includes(tag))
        await putTags(
          transaction,
          note,
          note.tags.filter((other) => other !== tag),
        );
    }),

  // Also takes the tag off every note that has it.
  delete: (tag: string) =>
    writeInTransaction(["tags", "notes"], async (transaction) => {
      await transaction.objectStore("tags").delete(tag);
      const notes = await transaction
        .objectStore("notes")
        .index("tags")
        .getAll(tag);
      for (const note of notes)
        await putTags(
          transaction,
          note,
          note.tags.filter((other) => other !== tag),
        );
    }),
};
