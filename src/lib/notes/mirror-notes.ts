import { foldersApi } from "~/api/notes/folders";
import { imagesApi } from "~/api/notes/images";
import { hasFolderAccess, mirrorApi } from "~/api/notes/mirror";
import { notesApi } from "~/api/notes/notes";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import type { Folder } from "~/schemas/notes/folders";
import { IMAGE_EXTENSIONS, imageTypeSchema } from "~/schemas/notes/images";
import type { Mirror, MirroredFiles } from "~/schemas/notes/mirror";
import type { Note } from "~/schemas/notes/notes";

import { toFileName } from "./export-notes";
import { listImageIds, replaceImageAddresses } from "./note-images";
import { replaceNoteLinkAddresses } from "./note-links";
import { getFolderPath } from "./note-tree";

type DiskFolder = Mirror["folder"];

// One tab at a time: two would write the same files, and one could lose what the other stored about them.
const withLock = <Result>(run: () => Promise<Result>) =>
  navigator.locks.request("devnote.mirror", run);

export function canMirrorNotes() {
  return window.showDirectoryPicker !== undefined;
}

// Asks for the folder. The same one again keeps the files the app wrote in it before; in another one nothing is the app's.
export async function connectMirror() {
  const folder = await window.showDirectoryPicker?.({
    id: "devnote-mirror",
    mode: "readwrite",
  });
  if (!folder) return;
  await withLock(async () => {
    const previous = await mirrorApi.get();
    const isSameFolder = await previous?.folder.isSameEntry(folder);
    isDiskChecked = false;
    await mirrorApi.save({
      folder,
      isOn: true,
      files: previous && isSameFolder ? previous.files : {},
    });
  });
}

// The files stay on disk.
export function disconnectMirror() {
  return withLock(async () => {
    const mirror = await mirrorApi.get();
    if (mirror) await mirrorApi.save({ ...mirror, isOn: false });
  });
}

// After a restart of the browser, which may not remember the permission. Browsers only ask after a click.
export async function requestMirrorAccess() {
  const mirror = await mirrorApi.get();
  await mirror?.folder.requestPermission({ mode: "readwrite" });
}

const isDomError = (error: unknown, name: string) =>
  error instanceof DOMException && error.name === name;

const splitPath = (path: string) => {
  const folderNames = path.split("/");
  const name = folderNames.pop() ?? "";
  return { folderNames, name };
};

const openFolder = async ({
  root,
  folderNames,
  create = false,
}: {
  root: DiskFolder;
  folderNames: readonly string[];
  create?: boolean;
}) => {
  let folder = root;
  for (const name of folderNames)
    folder = await folder.getDirectoryHandle(name, { create });
  return folder;
};

// `null` when there is no such file.
const readFile = async (root: DiskFolder, path: string) => {
  const { folderNames, name } = splitPath(path);
  try {
    const folder = await openFolder({ root, folderNames });
    return await (await folder.getFileHandle(name)).getFile();
  } catch (error) {
    if (isDomError(error, "NotFoundError")) return null;
    throw error;
  }
};

// The browser replaces the file once all of it is written, so a write that fails leaves the old one.
const writeFile = async ({
  root,
  path,
  content,
}: {
  root: DiskFolder;
  path: string;
  content: string | Blob;
}) => {
  const { folderNames, name } = splitPath(path);
  const folder = await openFolder({ root, folderNames, create: true });
  const file = await folder.getFileHandle(name, { create: true });
  const writable = await file.createWritable();
  try {
    await writable.write(content);
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => {});
    throw error;
  }
};

// Also deletes the folders it leaves empty. One with anything else in it stays.
const deleteFile = async (root: DiskFolder, path: string) => {
  const { folderNames, name } = splitPath(path);
  try {
    const folder = await openFolder({ root, folderNames });
    await folder.removeEntry(name);
    while (folderNames.length > 0) {
      const emptyName = folderNames.pop() ?? "";
      const parent = await openFolder({ root, folderNames });
      await parent.removeEntry(emptyName);
    }
  } catch (error) {
    const isGone = isDomError(error, "NotFoundError");
    const isNotEmpty = isDomError(error, "InvalidModificationError");
    if (!isGone && !isNotEmpty) throw error;
  }
};

const getHash = async (text: string) => {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

// An image never changes.
const IMAGE_HASH = "image";

// The same letters can be stored in two ways, which are one name for some disks.
const toDiskName = (name: string) => toFileName(name).normalize("NFC");

const getNoteFolder = (folders: readonly Folder[], { folderId }: Note) => {
  const path = getFolderPath({ folders, id: folderId });
  // In a folder that is gone: at the top level, as in the sidebar.
  if (!path) return "";
  const outermostId = path[0]?.parentId ?? folderId;
  const names = path.map(({ name }) => toDiskName(name) || "folder");
  // The pinned notes and the templates are folders too, and can have others in them.
  if (outermostId !== ROOT_FOLDER_ID) names.unshift(outermostId);
  return names.map((name) => `${name}/`).join("");
};

// Gives every note a path. One keeps the path it has while that still fits its title and folder, so notes that share a title
// do not swap files when they are sorted. A name that a file of the user has is never taken.
const assignNotePaths = async ({
  root,
  notes,
  folders,
  files,
  onError,
}: {
  root: DiskFolder;
  notes: readonly Note[];
  folders: readonly Folder[];
  files: MirroredFiles;
  onError: (error: unknown) => void;
}) => {
  const oldPaths = Map.groupBy(Object.keys(files), (path) => files[path].id);
  const paths = new Map<Note["id"], string>();
  const newNotes: { id: Note["id"]; start: string }[] = [];
  for (const note of notes) {
    const start =
      getNoteFolder(folders, note) + (toDiskName(note.title) || "note");
    const oldPath = oldPaths
      .get(note.id)
      ?.find(
        (path) =>
          path.startsWith(start) &&
          /^(_\d+)?\.md$/.test(path.slice(start.length)),
      );
    if (oldPath) paths.set(note.id, oldPath);
    else newNotes.push({ id: note.id, start });
  }

  const takenPaths = new Set(paths.values());
  const isFree = async (path: string) =>
    !takenPaths.has(path) &&
    (path in files || (await readFile(root, path)) === null);
  for (const { id, start } of newNotes) {
    try {
      let path = `${start}.md`;
      for (let copy = 2; !(await isFree(path)); copy++)
        path = `${start}_${copy}.md`;
      paths.set(id, path);
      takenPaths.add(path);
    } catch (error) {
      onError(error);
    }
  }
  return paths;
};

const assignImagePaths = async (
  notes: readonly Note[],
  files: MirroredFiles,
) => {
  const oldPaths = new Map(
    Object.entries(files).map(([path, { id }]) => [id, path]),
  );
  const paths = new Map<string, string>();
  for (const id of new Set(notes.flatMap(({ note }) => listImageIds(note)))) {
    const oldPath = oldPaths.get(id);
    if (oldPath) {
      paths.set(id, oldPath);
      continue;
    }
    const image = await imagesApi.get(id);
    const type = imageTypeSchema.safeParse(image?.blob.type);
    if (type.success)
      paths.set(id, `images/${id}.${IMAGE_EXTENSIONS[type.data]}`);
  }
  return paths;
};

// The address of a file in the text of another one.
const getRelativeAddress = (from: string, to: string) =>
  encodeURI("../".repeat(splitPath(from).folderNames.length) + to);

// Whether what is on disk was compared with the notes since the app started: a file may have been changed or deleted there.
// After that, the hashes say what to write.
let isDiskChecked = false;

// Makes the folder a copy of the notes: writes what changed, and deletes the files of notes that are gone. Only files the app
// wrote are touched. One that fails does not stop the others, and the first error is thrown at the end.
export function mirrorNotes() {
  return withLock(async () => {
    const mirror = await mirrorApi.get();
    if (!mirror?.isOn) return { needsAccess: false };
    const { folder: root } = mirror;
    if (!(await hasFolderAccess(root))) return { needsAccess: true };

    const errors: unknown[] = [];
    const [notes, folders] = await Promise.all([
      notesApi.list(),
      foldersApi.list(),
    ]);
    const imagePaths = await assignImagePaths(notes, mirror.files);
    const notePaths = await assignNotePaths({
      root,
      notes,
      folders,
      files: mirror.files,
      onError: (error) => errors.push(error),
    });
    const wantedPaths = new Set([
      ...imagePaths.values(),
      ...notePaths.values(),
    ]);

    // Stored before anything is written: a file that is not in the list would be taken for one of the user's.
    const files = { ...mirror.files };
    for (const [id, path] of [...imagePaths, ...notePaths])
      files[path] = { id, hash: files[path]?.hash ?? "" };
    if ([...wantedPaths].some((path) => !(path in mirror.files)))
      await mirrorApi.save({ ...mirror, files });

    const writeIfChanged = async ({
      path,
      hash,
      isOnDisk,
      getContent,
    }: {
      path: string;
      hash: string;
      isOnDisk: (file: File) => boolean | Promise<boolean>;
      getContent: () => Promise<string | Blob | undefined>;
    }) => {
      try {
        if (files[path].hash === hash) {
          if (isDiskChecked) return;
          const file = await readFile(root, path);
          if (file && (await isOnDisk(file))) return;
        }
        const content = await getContent();
        if (content === undefined) return;
        await writeFile({ root, path, content });
        files[path] = { ...files[path], hash };
      } catch (error) {
        errors.push(error);
      }
    };

    for (const [id, path] of imagePaths)
      await writeIfChanged({
        path,
        hash: IMAGE_HASH,
        isOnDisk: ({ size }) => size > 0,
        getContent: async () => (await imagesApi.get(id))?.blob,
      });
    for (const { id, note } of notes) {
      const path = notePaths.get(id);
      if (!path) continue;
      const getAddress =
        (paths: ReadonlyMap<string, string>) => (to: string) => {
          const target = paths.get(to);
          return target && getRelativeAddress(path, target);
        };
      const text = replaceNoteLinkAddresses({
        text: replaceImageAddresses({
          text: note,
          getAddress: getAddress(imagePaths),
        }),
        getAddress: getAddress(notePaths),
      });
      await writeIfChanged({
        path,
        hash: await getHash(text),
        isOnDisk: async (file) => (await file.text()) === text,
        getContent: async () => text,
      });
    }

    // Not after an error: the old file of a note may be the only one there is of it.
    if (errors.length === 0)
      for (const path of Object.keys(files)) {
        if (wantedPaths.has(path)) continue;
        try {
          await deleteFile(root, path);
          delete files[path];
        } catch (error) {
          errors.push(error);
        }
      }

    if (JSON.stringify(files) !== JSON.stringify(mirror.files))
      await mirrorApi.save({ ...mirror, files });
    if (errors.length > 0) throw errors[0];
    isDiskChecked = true;
    return { needsAccess: false };
  });
}
