import { subDays } from "date-fns";

import { getDatabase, writeInTransaction } from "~/api/database";
import { StorageError } from "~/lib/errors";
import { listImageIds } from "~/lib/notes/note-images";
import { uuid } from "~/lib/utils";
import {
  imageTypeSchema,
  type NoteImage,
  noteImageSchema,
} from "~/schemas/notes/images";

// How long an image that no note shows is kept: it can be in a text that is not saved yet, or come back with an undo.
const UNUSED_IMAGE_DAYS = 7;

export const imagesApi = {
  // Returns the ids, in the order of the files.
  create: (files: readonly Blob[]): Promise<NoteImage["id"][]> =>
    writeInTransaction(["images"], async (transaction) => {
      const ids: NoteImage["id"][] = [];
      for (const blob of files) {
        if (!imageTypeSchema.safeParse(blob.type).success)
          throw new StorageError("errorStorageImageType");
        const image = noteImageSchema.parse({
          id: uuid(),
          createdAt: new Date(),
          blob,
        } satisfies NoteImage);
        await transaction.objectStore("images").add(image);
        ids.push(image.id);
      }
      return ids;
    }),

  get: async (id: NoteImage["id"]): Promise<NoteImage | null> => {
    const image = await (await getDatabase()).get("images", id);
    return image ? noteImageSchema.parse(image) : null;
  },

  deleteUnused: () =>
    writeInTransaction(["images", "notes"], async (transaction) => {
      const notes = await transaction.objectStore("notes").getAll();
      const usedIds = new Set(notes.flatMap(({ note }) => listImageIds(note)));
      const lastDate = subDays(new Date(), UNUSED_IMAGE_DAYS);
      let cursor = await transaction.objectStore("images").openCursor();
      while (cursor) {
        const { id, createdAt } = cursor.value;
        if (!usedIds.has(id) && createdAt < lastDate) await cursor.delete();
        cursor = await cursor.continue();
      }
    }),
};
