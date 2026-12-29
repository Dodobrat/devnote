import z from "zod";

import { activityDaySchema } from "./activity";
import { storedFolderSchema } from "./folders";
import { imageTypeSchema, noteImageSchema } from "./images";
import { storedNoteSchema } from "./notes";
import { storedTrashedNoteSchema } from "./trash";

// Users keep these files: a change to the shape needs a new version, and the old ones must still be read.
export const BACKUP_VERSION = 1;

// The data file of a backup. The dates are text in it, and the images are files beside it.
export const backupFileSchema = z.object({
  version: z.literal(BACKUP_VERSION),
  createdAt: z.coerce.date(),
  notes: storedNoteSchema.array(),
  folders: storedFolderSchema.array(),
  trash: storedTrashedNoteSchema
    .extend({ deletedAt: z.coerce.date().catch(() => new Date()) })
    .array(),
  activity: activityDaySchema.array(),
  images: z
    .object({
      id: noteImageSchema.shape.id,
      createdAt: z.coerce.date(),
      type: imageTypeSchema,
    })
    .array(),
});
export type BackupFile = z.infer<typeof backupFileSchema>;
