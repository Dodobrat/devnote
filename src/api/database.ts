import { isValid } from "date-fns";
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
import { createActivityDay, toActivityDate } from "~/lib/notes/activity-day";
import { uuid } from "~/lib/utils";
import type { ActivityDay } from "~/schemas/notes/activity";
import { type Folder, FOLDER_NAME_MAX_LENGTH } from "~/schemas/notes/folders";
import type { NoteImage } from "~/schemas/notes/images";
import type { Note } from "~/schemas/notes/notes";
import type { TrashedNote } from "~/schemas/notes/trash";

import { byOrder, putInOrder, UNORDERED } from "./notes/order";

interface NotesDatabase extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      order: number;
      folderId: string;
      title: string;
    };
  };
  folders: {
    key: string;
    value: Folder;
  };
  images: {
    key: string;
    value: NoteImage;
  };
  trash: {
    key: string;
    value: TrashedNote;
  };
  activity: {
    key: string;
    value: ActivityDay;
  };
}

export type StoreName = StoreNames<NotesDatabase>;
type StoreNameList = [StoreName, ...StoreName[]];

// Users have their notes under this name and version: a change to the stores needs a new version and an upgrade step.
const DATABASE_NAME = "devnotes-db";
const DATABASE_VERSION = 12;

type UpgradeTransaction = IDBPTransaction<
  NotesDatabase,
  StoreName[],
  "versionchange"
>;

// A note as it was before version 5.
type TaggedNote = Note & { tags?: string[] };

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

// The folder that replaces the tag of a note. Empty when the note stays where it is: it has no tag or more than one, or
// the user has pinned it or put it in a folder.
const getTagFolderName = ({ folderId, tags = [] }: TaggedNote) => {
  const [tag, ...otherTags] = new Set(tags);
  if (!tag || otherTags.length > 0 || folderId !== ROOT_FOLDER_ID) return "";
  return tag.trim().slice(0, FOLDER_NAME_MAX_LENGTH).trim();
};

// Version 5 has no tags: a note with one goes to the folder of that name at the top level, after the notes in it.
const replaceTagsWithFolders = async (transaction: UpgradeTransaction) => {
  const notesStore = transaction.objectStore("notes");
  const foldersStore = transaction.objectStore("folders");
  const notes: TaggedNote[] = (await notesStore.getAll()).sort(byOrder);
  const topFolders = (await foldersStore.getAll())
    .filter(({ parentId }) => parentId === ROOT_FOLDER_ID)
    .sort(byOrder);

  const folderIds = new Map(topFolders.map(({ name, id }) => [name, id]));
  const newFolders = [...new Set(notes.map(getTagFolderName))]
    .filter((name) => name && !folderIds.has(name))
    .sort()
    .map((name) => ({
      id: uuid(),
      name,
      parentId: ROOT_FOLDER_ID,
      order: UNORDERED,
      icon: null,
      color: null,
    }));
  for (const { name, id } of newFolders) folderIds.set(name, id);
  await putInOrder({
    items: [...topFolders, ...newFolders],
    put: (folder) => foldersStore.put(folder),
  });

  const counts = new Map<string, number>();
  const putLast = async ({ tags: _tags, ...note }: TaggedNote) => {
    const order = counts.get(note.folderId) ?? 0;
    counts.set(note.folderId, order + 1);
    await notesStore.put({ ...note, order });
  };
  for (const note of notes) if (!getTagFolderName(note)) await putLast(note);
  for (const note of notes) {
    const folderId = folderIds.get(getTagFolderName(note));
    if (folderId) await putLast({ ...note, folderId });
  }
};

// Version 6 drops a flag that nothing used.
const removeProtectedFlag = async (transaction: UpgradeTransaction) => {
  const notesStore = transaction.objectStore("notes");
  for (const storedNote of await notesStore.getAll()) {
    const { isProtected: _isProtected, ...note } = storedNote as Note & {
      isProtected?: number;
    };
    await notesStore.put(note);
  }
};

// Version 8 remembers since when no note shows an image.
const addUnusedSince = async (transaction: UpgradeTransaction) => {
  let cursor = await transaction.objectStore("images").openCursor();
  while (cursor) {
    await cursor.update({ ...cursor.value, unusedSince: null });
    cursor = await cursor.continue();
  }
};

// Version 11 can lock a note.
const addLock = async (transaction: UpgradeTransaction) => {
  const notesStore = transaction.objectStore("notes");
  for (const note of await notesStore.getAll())
    await notesStore.put({ ...note, isLocked: false });
  const trashStore = transaction.objectStore("trash");
  for (const note of await trashStore.getAll())
    await trashStore.put({ ...note, isLocked: false });
};

// Version 12 records what is done each day. Of the days before it, only the dates in the notes are left.
const addActivity = async (transaction: UpgradeTransaction) => {
  const notes: Note[] = [
    ...(await transaction.objectStore("notes").getAll()),
    ...(await transaction.objectStore("trash").getAll()),
  ];
  const days = new Map<ActivityDay["date"], ActivityDay>();
  for (const { id, createdAt, updatedAt } of notes)
    for (const storedDate of [createdAt, updatedAt]) {
      // The notes are not checked here, and a date that is not one would stop the upgrade.
      const time = new Date(storedDate ?? NaN);
      if (!isValid(time)) continue;
      const date = toActivityDate(time);
      const day = days.get(date) ?? createActivityDay(date);
      days.set(date, day);
      if (!day.noteIds.includes(id)) day.noteIds.push(id);
    }
  for (const day of days.values())
    await transaction.objectStore("activity").put(day);
};

const upgradeStoredItems = async (
  transaction: UpgradeTransaction,
  oldVersion: number,
) => {
  if (oldVersion < 3) await moveNotesToFolders(transaction);
  if (oldVersion < 4) await addAppearance(transaction);
  if (oldVersion < 5) await replaceTagsWithFolders(transaction);
  if (oldVersion < 6) await removeProtectedFlag(transaction);
  if (oldVersion < 8) await addUnusedSince(transaction);
  if (oldVersion < 11) await addLock(transaction);
  if (oldVersion < 12) await addActivity(transaction);
};

const openDatabase = () =>
  new Promise<IDBPDatabase<NotesDatabase>>((resolve, reject) => {
    openDB<NotesDatabase>(DATABASE_NAME, DATABASE_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains("notes")) {
          const notesStore = db.createObjectStore("notes", { keyPath: "id" });
          notesStore.createIndex("order", "order");
          notesStore.createIndex("title", "title");
        }
        if (oldVersion < 3) {
          db.createObjectStore("folders", { keyPath: "id" });
          transaction.objectStore("notes").createIndex("folderId", "folderId");
        }
        if (oldVersion < 7) db.createObjectStore("images", { keyPath: "id" });
        if (oldVersion < 9) db.createObjectStore("trash", { keyPath: "id" });
        if (oldVersion < 12)
          db.createObjectStore("activity", { keyPath: "date" });
        // Some users still have a `tags` store, from before version 5, or a `mirror` one, from version 10: nothing reads them,
        // but a store is never deleted.
        // `unwrap`, as the types of idb only know the indexes there are now.
        const storedNotes = unwrap(transaction.objectStore("notes"));
        for (const oldIndex of ["isPinned", "tags"])
          if (storedNotes.indexNames.contains(oldIndex))
            storedNotes.deleteIndex(oldIndex);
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
      // The browser closed it by itself, as it may do to an app in the background. The next request opens it again.
      terminated: () => {
        database = undefined;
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

// Without this the browser may delete the notes, their only copy, when the disk is full. Some browsers ask the user, so not
// before there is a note to protect. Others decide by how much the app is used, so one that refused is asked again at the
// next start.
export async function requestPersistentStorage() {
  // Missing outside a secure context, such as the dev server at a LAN address.
  if (!("storage" in navigator) || (await navigator.storage.persisted()))
    return;
  if ((await (await getDatabase()).count("notes")) > 0)
    await navigator.storage.persist();
}

// Tells the other tabs and windows of the app which stores were written. Never this one: a channel does not get its own messages.
const changesChannel = new BroadcastChannel("devnote.changes");

export function listenToOtherWindows({
  onChange,
  signal,
}: {
  onChange: (storeNames: readonly StoreName[]) => void;
  signal: AbortSignal;
}) {
  changesChannel.addEventListener(
    "message",
    ({ data }: MessageEvent<StoreNameList>) => onChange(data),
    { signal },
  );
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
    changesChannel.postMessage(storeNames);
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
