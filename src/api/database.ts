import {
  type DBSchema,
  type IDBPDatabase,
  type IDBPTransaction,
  openDB,
  type StoreNames,
  unwrap,
} from "idb";

import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import { StorageError } from "~/lib/errors";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";

interface NotesDatabase extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      order: number;
      folderId: string;
      title: string;
      tags: string;
    };
  };
  folders: {
    key: string;
    value: Folder;
  };
  tags: {
    key: string;
    value: { name: string };
  };
}

type StoreName = StoreNames<NotesDatabase>;
type StoreNameList = [StoreName, ...StoreName[]];

// Users have their notes under this name and version: a change to the stores needs a new version and an upgrade step.
const DATABASE_NAME = "devnotes-db";
const DATABASE_VERSION = 4;

type UpgradeTransaction = IDBPTransaction<
  NotesDatabase,
  StoreName[],
  "versionchange"
>;

// Before version 3 a note was pinned or not. Now it is in a folder, and the pinned ones are in a folder of their own. Each
// of the two keeps its order. The notes are not checked here: one that is not valid is still the user's.
const moveNotesToFolders = async (transaction: UpgradeTransaction) => {
  let cursor = await transaction.objectStore("notes").openCursor();
  while (cursor) {
    const { isPinned, ...note } = cursor.value as Note & { isPinned?: number };
    await cursor.update({
      ...note,
      folderId: isPinned ? PINNED_FOLDER_ID : ROOT_FOLDER_ID,
    });
    cursor = await cursor.continue();
  }
};

// Version 4 gave notes and folders an icon and a color.
const addAppearance = async (transaction: UpgradeTransaction) => {
  const appearance = { icon: null, color: null };
  const notesStore = transaction.objectStore("notes");
  for (const note of await notesStore.getAll())
    await notesStore.put({ ...note, ...appearance });
  const foldersStore = transaction.objectStore("folders");
  for (const folder of await foldersStore.getAll())
    await foldersStore.put({ ...folder, ...appearance });
};

const upgradeStoredItems = async (
  transaction: UpgradeTransaction,
  oldVersion: number,
) => {
  if (oldVersion < 3) await moveNotesToFolders(transaction);
  if (oldVersion < 4) await addAppearance(transaction);
};

const openDatabase = () =>
  new Promise<IDBPDatabase<NotesDatabase>>((resolve, reject) => {
    openDB<NotesDatabase>(DATABASE_NAME, DATABASE_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains("notes")) {
          const notesStore = db.createObjectStore("notes", { keyPath: "id" });
          notesStore.createIndex("order", "order");
          notesStore.createIndex("title", "title");
          notesStore.createIndex("tags", "tags", { multiEntry: true });
        }
        if (!db.objectStoreNames.contains("tags")) {
          db.createObjectStore("tags", { keyPath: "name" });
        }
        if (oldVersion < 3) {
          db.createObjectStore("folders", { keyPath: "id" });
          const notesStore = transaction.objectStore("notes");
          notesStore.createIndex("folderId", "folderId");
          // Not `deleteIndex` of idb: its types only know the indexes there are now.
          const { indexNames } = unwrap(notesStore);
          if (indexNames.contains("isPinned"))
            unwrap(notesStore).deleteIndex("isPinned");
        }
        // `openDB` reports a failure too.
        transaction.done.catch(() => {});
        // `openDB` does not wait for this. Without the abort, an error would leave some items changed under the new version;
        // with it, the database stays as it was and does not open.
        upgradeStoredItems(transaction, oldVersion).catch(() => {
          try {
            transaction.abort();
          } catch {
            // The failed request has already ended it.
          }
        });
      },
      // Another tab still runs a version of the app that does not let go of the database. It is upgraded once that closes.
      blocked: () => reject(new StorageError("errorStorageBlocked")),
      // The other way around: a newer version of the app, in another tab, waits for this one.
      blocking: (_currentVersion, _blockedVersion, event) => {
        database = undefined;
        (event.target as IDBDatabase).close();
      },
    }).then(resolve, reject);
  });

let database: Promise<IDBPDatabase<NotesDatabase>> | undefined;

export function getDatabase() {
  database ??= openDatabase().catch((error: unknown) => {
    // Lets the next request try to open it again.
    database = undefined;
    throw error;
  });
  return database;
}

export type WriteTransaction<Names extends StoreNameList> = IDBPTransaction<
  NotesDatabase,
  Names,
  "readwrite"
>;

// Runs `write` in one transaction: all of it is stored, or, when it throws, none. IndexedDB alone commits what was
// written before an error thrown by our own code.
export async function writeInTransaction<Names extends StoreNameList, Result>(
  storeNames: Names,
  write: (transaction: WriteTransaction<Names>) => Promise<Result>,
): Promise<Result> {
  const transaction = (await getDatabase()).transaction(
    storeNames,
    "readwrite",
  );
  // A request that fails rejects both `write` and `done`; the error is reported once, from below.
  transaction.done.catch(() => {});
  try {
    const result = await write(transaction);
    await transaction.done;
    return result;
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      // The failed request has already ended it.
    }
    throw error;
  }
}
