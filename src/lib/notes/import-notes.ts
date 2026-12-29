import type { JSZipObject } from "jszip";

import { imagesApi } from "~/api/notes/images";
import { notesApi } from "~/api/notes/notes";
import { StorageError } from "~/lib/errors";
import { IMAGE_EXTENSIONS } from "~/schemas/notes/images";

import { BACKUP_DATA_FILE } from "./backup";
import { createImageAddress, parseImageAddress } from "./note-images";

// `images` are those of the zip the note came in, by their address in the text without its layout.
export type ImportedNote = {
  fileName: string;
  text: string;
  images?: ReadonlyMap<string, Blob>;
};

const isMarkdownFile = (name: string) => name.toLowerCase().endsWith(".md");
const isZipFile = (name: string) => name.toLowerCase().endsWith(".zip");
// macOS adds a hidden `__MACOSX/._file.md` beside every file it zips.
const isHiddenFile = (path: string) =>
  path.split("/").some((part) => part.startsWith("."));

// What is before the address of an image, in markdown or in an `<img>` tag, and the address.
const IMAGE_START =
  /(!\[(?:\\.|[^\\\]\n])*\]\(|<img\s(?:[^>]*?\s)?src\s*=\s*["']?)((?<=\()[^)\s]+|(?<=")[^"]+|(?<=')[^']+|(?<==\s*)[^\s"'>]+)/gi;

// The file in the zip that an address in a note leads to. The host only makes a relative address one that can be parsed.
const getPathInZip = ({
  address,
  notePath,
}: {
  address: string;
  notePath: string;
}) => {
  try {
    const base = new URL(encodeURI(notePath), "http://zip.invalid/");
    const url = new URL(address, base);
    return url.host === base.host
      ? decodeURIComponent(url.pathname.slice(1))
      : null;
  } catch {
    return null; // Not an address, or a `%` that is part of the name.
  }
};

const IMAGE_TYPES = new Map<string, string>([
  ...Object.entries(IMAGE_EXTENSIONS).map(
    ([type, extension]) => [extension, type] as const,
  ),
  ["jpeg", "image/jpeg"],
]);

const readImage = async (entry: JSZipObject) => {
  const extension = entry.name.split(".").at(-1)?.toLowerCase() ?? "";
  const type = IMAGE_TYPES.get(extension);
  // The files of a zip have no type.
  return type ? new Blob([await entry.async("blob")], { type }) : null;
};

async function readZip(file: File): Promise<ImportedNote[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(file);
  if (zip.file(BACKUP_DATA_FILE))
    throw new StorageError("errorStorageIsBackup");
  const entries = Object.values(zip.files).filter(
    ({ name, dir }) => !dir && isMarkdownFile(name) && !isHiddenFile(name),
  );
  return Promise.all(
    entries.map(async (entry) => {
      const text = await entry.async("string");
      const images = new Map<string, Blob>();
      for (const [, , addressInText = ""] of text.matchAll(IMAGE_START)) {
        const { address } = parseImageAddress(addressInText);
        const path = getPathInZip({ address, notePath: entry.name });
        const file = path && zip.file(path);
        const image = file && (await readImage(file));
        if (image) images.set(address, image);
      }
      return { fileName: entry.name, text, images };
    }),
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

// Stores the images of a note, and puts their new addresses in its text.
const importImages = async ({ text, images }: ImportedNote) => {
  if (!images?.size) return text;
  const ids = await imagesApi.create([...images.values()]);
  const newAddresses = new Map(
    [...images.keys()].map((address, index) => [
      address,
      `/image/${ids[index]}`,
    ]),
  );
  return text.replace(
    IMAGE_START,
    (_match, start: string, addressInText: string) => {
      const { address, layout } = parseImageAddress(addressInText);
      const newAddress = newAddresses.get(address);
      return (
        start +
        (newAddress
          ? createImageAddress({ address: newAddress, layout })
          : addressInText)
      );
    },
  );
};

// Creates a note per file, one after the other so they keep their order. One that fails does not stop the rest.
export async function importNotes(notes: readonly ImportedNote[]) {
  let createdCount = 0;
  const failedNotes: ImportedNote[] = [];
  for (const importedNote of notes) {
    const { fileName } = importedNote;
    try {
      const text = await importImages(importedNote);
      await notesApi.create({ note: `<!-- ${fileName} -->\n\n${text}` });
      createdCount++;
    } catch {
      failedNotes.push(importedNote);
    }
  }
  return { createdCount, failedNotes };
}
