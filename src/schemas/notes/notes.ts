import z from "zod";

import { zodI18nKey } from "~/lib/zod-error-map";

import { appearanceSchema } from "./appearance";
import { folderIdSchema } from "./folders";

const TITLE_MIN_LENGTH = 2;
const TITLE_MAX_LENGTH = 100;

// IndexedDB cannot index booleans, so a flag is stored as 0 or 1.
const flagSchema = z.number().int().min(0).max(1);

export const noteTitleSchema = z
  .string()
  .trim()
  .min(TITLE_MIN_LENGTH, zodI18nKey("fieldTooShort"))
  .max(TITLE_MAX_LENGTH, zodI18nKey("fieldTooLong"));

// A note as it is stored. The shape is what users already have in their browsers, so a change needs a database upgrade.
export const noteSchema = z.object({
  id: z.uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date().nullable(),
  title: noteTitleSchema,
  order: z.coerce.number().int(),
  folderId: folderIdSchema,
  isProtected: flagSchema,
  note: z.string(),
  ...appearanceSchema.shape,
});
export type Note = z.infer<typeof noteSchema>;

export const noteUpdateSchema = noteSchema
  .pick({
    isProtected: true,
    note: true,
    title: true,
    icon: true,
    color: true,
  })
  .partial()
  .extend({ id: noteSchema.shape.id });
export type NoteUpdate = z.infer<typeof noteUpdateSchema>;

export const noteTitleFormSchema = z.object({ title: noteTitleSchema });

// The search params of a new note: the folder it is created in, the top level without one.
export const newNoteSearchSchema = z.object({
  folderId: folderIdSchema.optional().catch(undefined),
});
