import { deleteDB, type IDBPDatabase, openDB } from "idb";
import { afterEach, expect, it } from "vitest";

import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";

import { foldersApi } from "./notes/folders";
import { notesApi } from "./notes/notes";
import { tagsApi } from "./notes/tags";

// The database as the versions before folders made it: version 1 had no tags.
const DATABASE_NAME = "devnotes-db";
const createOldDatabase = async (version: 1 | 2) => {
  await deleteDB(DATABASE_NAME);
  return openDB(DATABASE_NAME, version, {
    upgrade(db) {
      const notesStore = db.createObjectStore("notes", { keyPath: "id" });
      notesStore.createIndex("order", "order");
      notesStore.createIndex("isPinned", "isPinned");
      notesStore.createIndex("title", "title");
      notesStore.createIndex("tags", "tags", { multiEntry: true });
      if (version === 2) db.createObjectStore("tags", { keyPath: "name" });
    },
  });
};

const createOldNote = (index: number, isPinned: 0 | 1, order: number) => ({
  id: `00000000-0000-4000-8000-00000000000${index}`,
  createdAt: new Date("2025-01-02T03:04:05Z"),
  updatedAt: index % 2 ? new Date("2025-02-03T04:05:06Z") : null,
  title: `Note ${index}`,
  order,
  isPinned,
  isProtected: 0,
  note: `# Note ${index}\n\nText`,
  tags: index % 2 ? ["work"] : [],
});

const OLD_NOTES = [
  createOldNote(1, 0, 1),
  createOldNote(2, 1, 1),
  createOldNote(3, 0, 0),
  createOldNote(4, 1, 0),
];

const addOldNotes = async (database: IDBPDatabase) => {
  for (const note of OLD_NOTES) await database.add("notes", note);
};

const listTitles = async (folderId: string) =>
  (await notesApi.list())
    .filter((note) => note.folderId === folderId)
    .map(({ title }) => title);

let oldDatabase: IDBPDatabase | undefined;
// A database left open would block the next test.
afterEach(() => oldDatabase?.close());

it.each([1, 2] as const)(
  "keeps every note of a version %i database, in its order, the pinned ones in their folder",
  async (version) => {
    oldDatabase = await createOldDatabase(version);
    await addOldNotes(oldDatabase);
    if (version === 2) await oldDatabase.add("tags", { name: "work" });
    oldDatabase.close();

    expect(await listTitles(PINNED_FOLDER_ID)).toEqual(["Note 4", "Note 2"]);
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["Note 3", "Note 1"]);
    expect(await foldersApi.list()).toEqual([]);
    expect(await tagsApi.list()).toEqual(version === 2 ? ["work"] : []);

    for (const { isPinned, ...oldNote } of OLD_NOTES)
      expect(await notesApi.get(oldNote.id)).toEqual({
        ...oldNote,
        folderId: isPinned ? PINNED_FOLDER_ID : ROOT_FOLDER_ID,
      });
  },
);

it("says so while another tab holds the old version, and upgrades once that is closed", async () => {
  oldDatabase = await createOldDatabase(2);
  await addOldNotes(oldDatabase);

  await expect(notesApi.list()).rejects.toThrow("errorStorageBlocked");
  oldDatabase.close();
  expect(await notesApi.list()).toHaveLength(OLD_NOTES.length);
});
