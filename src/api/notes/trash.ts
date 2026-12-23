import { subDays } from "date-fns";

import { getDatabase, writeInTransaction } from "~/api/database";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { TRASH_DAYS } from "~/constants/trash";
import { noteSchema } from "~/schemas/notes/notes";
import { type TrashedNote, trashedNoteSchema } from "~/schemas/notes/trash";

import { hasFolder } from "./folders";
import { listInFolder, putNotesInOrder, writeNotes } from "./notes";
import { byOrder, UNORDERED } from "./order";

// `notesApi.delete` puts notes in here.
export const trashApi = {
  // The last deleted note first.
  list: async (): Promise<TrashedNote[]> => {
    const notes = await (await getDatabase()).getAll("trash");
    return trashedNoteSchema
      .array()
      .parse(
        notes.sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime()),
      );
  },

  // Each note goes back to its place in its folder, or on top of the top level when that folder is gone.
  restore: (ids: readonly TrashedNote["id"][]) =>
    writeNotes(async (transaction) => {
      const trashStore = transaction.objectStore("trash");
      const trashedNotes: TrashedNote[] = [];
      for (const id of ids) {
        const trashedNote = await trashStore.get(id);
        if (trashedNote) trashedNotes.push(trashedNote);
      }
      // From the first one, so each finds the notes that were before it in their places.
      for (const { deletedAt: _deletedAt, ...note } of trashedNotes.sort(
        byOrder,
      )) {
        const isFolderThere = await hasFolder(transaction, note.folderId);
        const folderId = isFolderThere ? note.folderId : ROOT_FOLDER_ID;
        const otherNotes = await listInFolder(transaction, folderId);
        await putNotesInOrder(
          transaction,
          otherNotes.toSpliced(
            isFolderThere ? note.order : 0,
            0,
            noteSchema.parse({ ...note, folderId, order: UNORDERED }),
          ),
        );
        await trashStore.delete(note.id);
      }
    }),

  // For good. Their images go later, with the other unused ones (`imagesApi.deleteUnused`).
  delete: (ids: readonly TrashedNote["id"][]) =>
    writeInTransaction(["trash"], async (transaction) => {
      for (const id of ids) await transaction.objectStore("trash").delete(id);
    }),

  deleteExpired: () =>
    writeInTransaction(["trash"], async (transaction) => {
      const lastDate = subDays(new Date(), TRASH_DAYS);
      let cursor = await transaction.objectStore("trash").openCursor();
      while (cursor) {
        if (cursor.value.deletedAt < lastDate) await cursor.delete();
        cursor = await cursor.continue();
      }
    }),
};
