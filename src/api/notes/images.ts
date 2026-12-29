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
import { storedNoteSchema } from "~/schemas/notes/notes";

// How long an image is kept once no note shows it: it can be in a text that is not saved yet, or come back with an undo.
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
          unusedSince: null,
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

  // Counts from when an image was first found unused, not from when it was added: an old one can have been cut a moment ago.
  deleteUnused: () =>
    writeInTransaction(["images", "notes", "trash"], async (transaction) => {
      const notes = storedNoteSchema.array().parse([
        ...(await transaction.objectStore("notes").getAll()),
        // A restored note needs its images.
        ...(await transaction.objectStore("trash").getAll()),
      ]);
      const usedIds = new Set(notes.flatMap(({ note }) => listImageIds(note)));
      const now = new Date();
      const lastDate = subDays(now, UNUSED_IMAGE_DAYS);
      let cursor = await transaction.objectStore("images").openCursor();
      while (cursor) {
        const image = cursor.value;
        const { unusedSince } = image;
        const isUsed = usedIds.has(image.id);
        if (isUsed && unusedSince)
          await cursor.update({ ...image, unusedSince: null });
        else if (!isUsed && !unusedSince)
          await cursor.update({ ...image, unusedSince: now });
        else if (unusedSince && unusedSince < lastDate) await cursor.delete();
        cursor = await cursor.continue();
      }
    }),
};
