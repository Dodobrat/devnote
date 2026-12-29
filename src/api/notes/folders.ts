import {
  getDatabase,
  writeInTransaction,
  type WriteTransaction,
} from "~/api/database";
import { StorageError } from "~/lib/errors";
import {
  getFolderPath,
  isBuiltInFolder,
  LAST_INDEX,
} from "~/lib/notes/note-tree";
import { uuid } from "~/lib/utils";
import {
  type Folder,
  folderSchema,
  type FolderUpdate,
  folderUpdateSchema,
  storedFolderSchema,
} from "~/schemas/notes/folders";

import { byOrder, putInOrder, UNORDERED } from "./order";

type FoldersTransaction = WriteTransaction<["folders", "notes"]>;

const writeFolders = <Result>(
  write: (transaction: FoldersTransaction) => Promise<Result>,
) => writeInTransaction(["folders", "notes"], write);

const getOrThrow = async (
  transaction: FoldersTransaction,
  id: Folder["id"],
) => {
  const folder = await transaction.objectStore("folders").get(id);
  if (!folder) throw new StorageError("errorStorageFolderNotFound");
  return storedFolderSchema.parse(folder);
};

const listAll = async (transaction: FoldersTransaction) =>
  storedFolderSchema
    .array()
    .parse(await transaction.objectStore("folders").getAll())
    .sort(byOrder);

// The folders are not checked: most of them only get a new number, and a bad one must not stop a change to another.
const putFoldersInOrder = (
  transaction: FoldersTransaction,
  folders: readonly Folder[],
) =>
  putInOrder({
    items: folders,
    put: (folder) => transaction.objectStore("folders").put(folder),
  });

// Puts a new or a moved folder at `index` of the folders in its parent.
const placeFolder = async (
  transaction: FoldersTransaction,
  { folder, index }: { folder: Folder; index: number },
) => {
  const folders = await listAll(transaction);
  const path = getFolderPath({ folders, id: folder.parentId });
  if (!path) throw new StorageError("errorStorageFolderNotFound");
  if (path.some(({ id }) => id === folder.id))
    throw new StorageError("errorStorageFolderInItself");

  const siblings = folders.filter(
    ({ id, parentId }) => parentId === folder.parentId && id !== folder.id,
  );
  await putFoldersInOrder(
    transaction,
    siblings.toSpliced(index, 0, { ...folder, order: UNORDERED }),
  );
};

export const foldersApi = {
  // Every folder; those with the same parent are in the user's order.
  list: async (): Promise<Folder[]> => {
    const folders = await (await getDatabase()).getAll("folders");
    return storedFolderSchema.array().parse(folders).sort(byOrder);
  },

  // A new folder goes last of the folders in its parent. Returns its id.
  create: ({ name, parentId }: Pick<Folder, "name" | "parentId">) =>
    writeFolders(async (transaction) => {
      const id = uuid();
      await placeFolder(transaction, {
        folder: folderSchema.parse({
          id,
          name,
          parentId,
          order: UNORDERED,
          icon: null,
          color: null,
        } satisfies Folder),
        index: LAST_INDEX,
      });
      return id;
    }),

  update: (update: FolderUpdate) =>
    writeFolders(async (transaction) => {
      const changes = folderUpdateSchema.parse(update);
      const folder = await getOrThrow(transaction, changes.id);
      await transaction
        .objectStore("folders")
        .put(folderSchema.parse({ ...folder, ...changes }));
    }),

  // `index` counts the folders in the new parent without the moved one.
  move: ({
    id,
    parentId,
    index,
  }: Pick<Folder, "id" | "parentId"> & { index: number }) =>
    writeFolders(async (transaction) => {
      const folder = await getOrThrow(transaction, id);
      await placeFolder(transaction, {
        folder: { ...folder, parentId },
        index,
      });
      if (folder.parentId === parentId) return;
      const leftFolders = await listAll(transaction);
      await putFoldersInOrder(
        transaction,
        leftFolders.filter((other) => other.parentId === folder.parentId),
      );
    }),

  // Deletes the folder only: what is in it goes to the end of its parent.
  delete: (id: Folder["id"]) =>
    writeFolders(async (transaction) => {
      const { parentId } = await getOrThrow(transaction, id);
      await transaction.objectStore("folders").delete(id);

      const folders = await listAll(transaction);
      await putFoldersInOrder(transaction, [
        ...folders.filter((folder) => folder.parentId === parentId),
        ...folders
          .filter((folder) => folder.parentId === id)
          .map((folder) => ({ ...folder, parentId, order: UNORDERED })),
      ]);

      const notesStore = transaction.objectStore("notes");
      const listNotes = async (folderId: string) =>
        (await notesStore.index("folderId").getAll(folderId)).sort(byOrder);
      await putInOrder({
        items: [
          ...(await listNotes(parentId)),
          ...(await listNotes(id)).map((note) => ({
            ...note,
            folderId: parentId,
            order: UNORDERED,
          })),
        ],
        put: (note) => notesStore.put(note),
      });
    }),
};

// For the requests of notes, inside their own transaction.
export async function hasFolder(
  transaction: WriteTransaction<["activity", "folders", "notes", "trash"]>,
  id: string,
) {
  return (
    isBuiltInFolder(id) ||
    (await transaction.objectStore("folders").count(id)) > 0
  );
}
