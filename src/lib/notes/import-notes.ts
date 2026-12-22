import { notesApi } from "~/api/notes/notes";

export type ImportedNote = { fileName: string; text: string };

const isMarkdownFile = (name: string) => name.toLowerCase().endsWith(".md");
const isZipFile = (name: string) => name.toLowerCase().endsWith(".zip");
// macOS adds a hidden `__MACOSX/._file.md` beside every file it zips.
const isHiddenFile = (path: string) =>
  path.split("/").some((part) => part.startsWith("."));

async function readZip(file: File): Promise<ImportedNote[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter(
    ({ name, dir }) => !dir && isMarkdownFile(name) && !isHiddenFile(name),
  );
  return Promise.all(
    entries.map(async (entry) => ({
      fileName: entry.name,
      text: await entry.async("string"),
    })),
  );
}

// The markdown files picked, those inside a picked zip included. Anything else is left out.
export async function readNoteFiles(
  files: readonly File[],
): Promise<ImportedNote[]> {
  const notes = await Promise.all(
    files.map(async (file) => {
      if (isZipFile(file.name)) return readZip(file);
      if (!isMarkdownFile(file.name)) return [];
      return [{ fileName: file.name, text: await file.text() }];
    }),
  );
  return notes.flat();
}

// Adds the notes of files not in the list yet, and names those that were.
export function addImportedNotes({
  current,
  added,
}: {
  current: readonly ImportedNote[];
  added: readonly ImportedNote[];
}) {
  const notes = [...current];
  const duplicates: string[] = [];
  for (const note of added) {
    if (notes.some(({ fileName }) => fileName === note.fileName))
      duplicates.push(note.fileName);
    else notes.push(note);
  }
  return { notes, duplicates };
}

// Creates a note per file, one after the other so they keep their order. One that fails does not stop the rest.
export async function importNotes(notes: readonly ImportedNote[]) {
  let createdCount = 0;
  const failedNotes: ImportedNote[] = [];
  for (const importedNote of notes) {
    const { fileName, text } = importedNote;
    try {
      await notesApi.create({ note: `<!-- ${fileName} -->\n\n${text}` });
      createdCount++;
    } catch {
      failedNotes.push(importedNote);
    }
  }
  return { createdCount, failedNotes };
}
