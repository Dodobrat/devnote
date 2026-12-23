import z from "zod";

// The folder on disk that has a copy of the notes, as it is stored.
export const mirrorSchema = z.object({
  // Not `z.instanceof`: that reads the class right away, and it is missing outside a secure context.
  folder: z.custom<FileSystemDirectoryHandle>(
    (value) => value instanceof FileSystemDirectoryHandle,
  ),
  isOn: z.boolean(),
  // What the app has written in the folder, by path: the id of the note or image, and the hash of the content. The hash is
  // empty until the file is written. A file that is not in here is the user's own.
  files: z.record(z.string(), z.object({ id: z.uuid(), hash: z.string() })),
});
export type Mirror = z.infer<typeof mirrorSchema>;
export type MirroredFiles = Mirror["files"];
