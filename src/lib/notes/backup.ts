import { backupApi, type StoredData } from "~/api/notes/backup";
import { StorageError } from "~/lib/errors";
import {
  BACKUP_VERSION,
  type BackupFile,
  backupFileSchema,
} from "~/schemas/notes/backup";
import {
  IMAGE_EXTENSIONS,
  imageTypeSchema,
  type NoteImage,
} from "~/schemas/notes/images";

import { confirmUser } from "./note-lock";

// Tells a backup from any other zip, such as one of exported notes.
export const BACKUP_DATA_FILE = "devnote-backup.json";

const getImagePath = ({
  id,
  type,
}: Pick<BackupFile["images"][number], "id" | "type">) =>
  `images/${id}.${IMAGE_EXTENSIONS[type]}`;

// All there is in the database, in a zip. An export is for other apps; this one is to get everything back as it was.
export async function createBackup() {
  const { default: JSZip } = await import("jszip");
  const { images, ...data } = await backupApi.get();
  if ([...data.notes, ...data.trash].some(({ isLocked }) => isLocked))
    await confirmUser();

  const zip = new JSZip();
  const imageEntries = images.flatMap(({ id, createdAt, blob }) => {
    const type = imageTypeSchema.safeParse(blob.type);
    if (!type.success) return [];
    const entry = { id, createdAt, type: type.data };
    zip.file(getImagePath(entry), blob);
    return [entry];
  });
  zip.file(
    BACKUP_DATA_FILE,
    JSON.stringify({
      version: BACKUP_VERSION,
      createdAt: new Date(),
      ...data,
      images: imageEntries,
    } satisfies BackupFile),
  );
  return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}

export type Backup = StoredData & Pick<BackupFile, "createdAt">;

export async function readBackup(file: File): Promise<Backup> {
  const { default: JSZip } = await import("jszip");
  // Anything that is not a zip fails to load.
  const zip = await JSZip.loadAsync(file).catch(() => null);
  const dataFile = zip?.file(BACKUP_DATA_FILE);
  if (!zip || !dataFile) throw new StorageError("errorStorageNotBackup");

  const json: unknown = JSON.parse(await dataFile.async("string"));
  const { version: _version, images, ...data } = backupFileSchema.parse(json);
  const storedImages = await Promise.all(
    images.map(async ({ id, createdAt, type }): Promise<NoteImage[]> => {
      const content = await zip.file(getImagePath({ id, type }))?.async("blob");
      if (!content) return [];
      // The files of a zip have no type.
      const blob = new Blob([content], { type });
      return [{ id, createdAt, blob, unusedSince: null }];
    }),
  );
  return { ...data, images: storedImages.flat() };
}
