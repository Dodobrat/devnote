import { getDatabase, writeInTransaction } from "~/api/database";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { removeLinkTitles } from "~/lib/notes/note-links";
import { getBackupTitle } from "~/lib/notes/note-title";
import { getFolderPath } from "~/lib/notes/note-tree";
import { uuid } from "~/lib/utils";
import { type ActivityDay, activityDaySchema } from "~/schemas/notes/activity";
import { type Folder, storedFolderSchema } from "~/schemas/notes/folders";
import { type NoteImage, noteImageSchema } from "~/schemas/notes/images";
import { type Note, storedNoteSchema } from "~/schemas/notes/notes";
import {
  storedTrashedNoteSchema,
  type TrashedNote,
} from "~/schemas/notes/trash";

import { byOrder, putInOrder, UNORDERED } from "./order";

// Everything in the database.
export type StoredData = {
  notes: Note[];
  folders: Folder[];
  trash: TrashedNote[];
  activity: ActivityDay[];
  images: NoteImage[];
};

const STORE_NAMES = [
  "activity",
  "folders",
  "images",
  "notes",
  "trash",
] as const satisfies readonly (keyof StoredData)[];

// Each new item takes the place it had, after the one that is there now.
const insertInOrder = <Item extends { order: number }>({
  items,
  newItems,
}: {
  items: readonly Item[];
  newItems: readonly Item[];
}) =>
  [
    ...items.map((item) => ({ item, order: item.order })),
    ...newItems.map((item) => ({
      item: { ...item, order: UNORDERED },
      order: item.order,
    })),
  ]
    .sort(byOrder)
    .map(({ item }) => item);

export const backupApi = {
  get: async (): Promise<StoredData> => {
    // One transaction, so nothing changes between the stores.
    const transaction = (await getDatabase()).transaction(STORE_NAMES);
    const [notes, folders, trash, activity, images] = await Promise.all([
      transaction.objectStore("notes").getAll(),
      transaction.objectStore("folders").getAll(),
      transaction.objectStore("trash").getAll(),
      transaction.objectStore("activity").getAll(),
      transaction.objectStore("images").getAll(),
    ]);
    return {
      notes: storedNoteSchema.array().parse(notes),
      folders: storedFolderSchema.array().parse(folders),
      trash: storedTrashedNoteSchema.array().parse(trash),
      // One that is damaged must not keep the notes from being backed up.
      activity: activity.filter(
        (day) => activityDaySchema.safeParse(day).success,
      ),
      images: images.filter(
        (image) => noteImageSchema.safeParse(image).success,
      ),
    };
  },

  // Only adds: what is here stays as it is. A note with another text by now gets the one of the backup beside it, as a copy. Returns
  // how many notes were added.
  restore: (backup: StoredData): Promise<number> =>
    writeInTransaction([...STORE_NAMES], async (transaction) => {
      const imagesStore = transaction.objectStore("images");
      for (const image of backup.images)
        if ((await imagesStore.count(image.id)) === 0)
          await imagesStore.put({ ...image, unusedSince: null });

      const foldersStore = transaction.objectStore("folders");
      const storedFolders = await foldersStore.getAll();
      const storedFolderIds = new Set(storedFolders.map(({ id }) => id));
      const missingFolders = backup.folders.filter(
        ({ id }) => !storedFolderIds.has(id),
      );
      const folders = [...storedFolders, ...missingFolders];
      const getReachableId = (id: Folder["id"]) =>
        getFolderPath({ folders, id }) ? id : ROOT_FOLDER_ID;
      const newFolders = missingFolders.map((folder) => ({
        ...folder,
        parentId: getReachableId(folder.parentId),
      }));
      for (const parentId of new Set(newFolders.map((item) => item.parentId))) {
        const isInParent = (folder: Folder) => folder.parentId === parentId;
        await putInOrder({
          items: insertInOrder({
            items: storedFolders.filter(isInParent),
            newItems: newFolders.filter(isInParent),
          }),
          put: (folder) => foldersStore.put(folder),
        });
      }

      const notesStore = transaction.objectStore("notes");
      const trashStore = transaction.objectStore("trash");
      const storedNotes = await notesStore.getAll();
      const storedNotesById = new Map(
        storedNotes.map((note) => [note.id, note]),
      );
      // The texts that need no copy. Those of earlier copies are in it, so restoring a backup twice adds nothing.
      const storedTexts = new Set([
        "",
        ...storedNotes.map(({ note }) => removeLinkTitles(String(note))),
      ]);
      const newNotes: Note[] = [];
      for (const note of backup.notes) {
        const storedNote = storedNotesById.get(note.id);
        if (!storedNote) {
          newNotes.push({ ...note, folderId: getReachableId(note.folderId) });
          // Deleted since the backup. Two notes never share an id, also not with one in the trash.
          const trashedNote = await trashStore.get(note.id);
          if (!trashedNote) continue;
          await trashStore.delete(note.id);
          if (trashedNote.note !== note.note)
            await trashStore.put({ ...trashedNote, id: uuid() });
        } else if (!storedTexts.has(removeLinkTitles(note.note)))
          newNotes.push({
            ...note,
            id: uuid(),
            title: getBackupTitle(note.title),
            folderId: storedNote.folderId,
            order: storedNote.order,
            isLocked: note.isLocked || storedNote.isLocked,
          });
      }
      for (const folderId of new Set(newNotes.map((note) => note.folderId))) {
        const isInFolder = (note: Note) => note.folderId === folderId;
        await putInOrder({
          items: insertInOrder({
            items: storedNotes.filter(isInFolder),
            newItems: newNotes.filter(isInFolder),
          }),
          put: (note) => notesStore.put(note),
        });
      }

      for (const note of backup.trash)
        if (
          (await notesStore.count(note.id)) === 0 &&
          (await trashStore.count(note.id)) === 0
        )
          await trashStore.put(note);

      const activityStore = transaction.objectStore("activity");
      for (const day of backup.activity) {
        const storedDay = await activityStore.get(day.date);
        await activityStore.put({
          date: day.date,
          noteIds: [
            ...new Set([...(storedDay?.noteIds ?? []), ...day.noteIds]),
          ],
          seconds: Math.max(storedDay?.seconds ?? 0, day.seconds),
        });
      }
      return newNotes.length;
    }),
};
