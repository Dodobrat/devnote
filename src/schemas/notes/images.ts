import z from "zod";

// The images every browser shows, and the extension of their files.
export const IMAGE_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
} as const;
export const imageTypeSchema = z.enum(
  Object.keys(IMAGE_EXTENSIONS) as (keyof typeof IMAGE_EXTENSIONS)[], // `keys` only gives strings.
);

// An image as it is stored. The notes that show it have its id in their text (`lib/notes/note-images.ts`).
export const noteImageSchema = z.object({
  id: z.uuid(),
  createdAt: z.date(),
  blob: z.instanceof(Blob),
  // When the app first found that no note shows it. `null` while one does, and until the app has looked.
  unusedSince: z.date().nullable(),
});
export type NoteImage = z.infer<typeof noteImageSchema>;
