import {
  type DBSchema,
  type IDBPDatabase,
  type IDBPTransaction,
  openDB,
  type StoreNames,
} from "idb";

import type { Note } from "~/schemas/notes/notes";

interface NotesDatabase extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      order: number;
      isPinned: number;
      title: string;
      tags: string;
    };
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
const DATABASE_VERSION = 2;

let database: Promise<IDBPDatabase<NotesDatabase>> | undefined;

export function getDatabase() {
  database ??= openDB<NotesDatabase>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("notes")) {
        const notesStore = db.createObjectStore("notes", { keyPath: "id" });
        notesStore.createIndex("order", "order");
        notesStore.createIndex("isPinned", "isPinned");
        notesStore.createIndex("title", "title");
        notesStore.createIndex("tags", "tags", { multiEntry: true });
      }
      if (!db.objectStoreNames.contains("tags")) {
        db.createObjectStore("tags", { keyPath: "name" });
      }
    },
  }).catch((error: unknown) => {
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
