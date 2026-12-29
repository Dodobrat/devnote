import { imagesApi } from "~/api/notes/images";
import { notesApi } from "~/api/notes/notes";
import { StorageError } from "~/lib/errors";
import { IMAGE_EXTENSIONS, imageTypeSchema } from "~/schemas/notes/images";
import type { Note } from "~/schemas/notes/notes";

import { listImageIds, replaceImageAddresses } from "./note-images";
import { confirmUser } from "./note-lock";

// A file name has room for 255 bytes, and a letter can take four.
const FILE_NAME_MAX_LETTERS = 60;

const toFileName = (title: string, number: number) => {
  const name = title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\p{L}\p{M}\p{N}_]/gu, "");
  return [...name].slice(0, FILE_NAME_MAX_LETTERS).join("") || `note_${number}`;
};

export function getExportFileName({ title }: Pick<Note, "title">) {
  return `${toFileName(title, 1)}.md`;
}

// Each note with a name of its own. Notes can share a title, and two files with one name would leave only the last in the zip.
const nameFiles = (notes: readonly Note[]) => {
  const usedNames = new Set<string>();
  return notes.map((note, index) => {
    const baseName = toFileName(note.title, index + 1);
    let name = baseName;
    for (let copy = 2; usedNames.has(name); copy++)
      name = `${baseName}_${copy}`;
    usedNames.add(name);
    return { note, fileName: `${name}.md` };
  });
};

// The notes, and in a folder beside them the images they show.
export async function exportNotes(ids: readonly Note["id"][]) {
  const { default: JSZip } = await import("jszip");
  const found = await Promise.all(ids.map(notesApi.get));
  const notes = found.filter((note) => note !== null);
  if (notes.length === 0) throw new StorageError("errorStorageNoteNotFound");
  if (notes.some(({ isLocked }) => isLocked)) await confirmUser();

  const zip = new JSZip();

  const imagePaths = new Map<string, string>();
  for (const id of new Set(notes.flatMap(({ note }) => listImageIds(note)))) {
    const image = await imagesApi.get(id);
    const type = imageTypeSchema.safeParse(image?.blob.type);
    if (!image || !type.success) continue;
    const path = `images/${id}.${IMAGE_EXTENSIONS[type.data]}`;
    zip.file(path, image.blob);
    imagePaths.set(id, path);
  }
  for (const { note, fileName } of nameFiles(notes))
    zip.file(
      fileName,
      replaceImageAddresses({
        text: note.note,
        getAddress: (id) => imagePaths.get(id),
      }),
    );
  return zip.generateAsync({ type: "blob" });
}

// With its images when it has some, which takes a zip.
export async function exportNote({
  id,
  note,
  isLocked,
}: Pick<Note, "id" | "note" | "isLocked">) {
  if (listImageIds(note).length > 0) return exportNotes([id]);
  if (isLocked) await confirmUser();
  return new Blob([note], { type: "text/markdown" });
}
