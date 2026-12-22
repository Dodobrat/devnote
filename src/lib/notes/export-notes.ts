import { notesApi } from "~/api/notes/notes";
import { StorageError } from "~/lib/errors";
import type { Note } from "~/schemas/notes/notes";

const toSnakeCase = (title: string) =>
  title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

// One name per note, in order. Notes can share a title, and two files with one name would leave only the last in the zip.
export function getExportFileNames(notes: readonly Pick<Note, "title">[]) {
  const usedNames = new Set<string>();
  return notes.map(({ title }, index) => {
    const baseName = toSnakeCase(title) || `note_${index + 1}`;
    let name = baseName;
    for (let copy = 2; usedNames.has(name); copy++)
      name = `${baseName}_${copy}`;
    usedNames.add(name);
    return `${name}.md`;
  });
}

export async function exportNotes(ids: readonly Note["id"][]) {
  const { default: JSZip } = await import("jszip");
  const found = await Promise.all(ids.map(notesApi.get));
  const notes = found.filter((note) => note !== null);
  if (notes.length === 0) throw new StorageError("errorStorageNoteNotFound");

  const zip = new JSZip();
  const names = getExportFileNames(notes);
  notes.forEach(({ note }, index) => zip.file(names[index], note));
  return zip.generateAsync({ type: "blob" });
}
