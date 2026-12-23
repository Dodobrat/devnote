import z from "zod";

import { zodI18nKey } from "~/lib/zod-error-map";

import { appearanceSchema } from "./appearance";
import { folderIdSchema } from "./folders";

const TITLE_MIN_LENGTH = 2;
export const NOTE_TITLE_MAX_LENGTH = 100;

export const noteTitleSchema = z
  .string()
  .trim()
  .min(TITLE_MIN_LENGTH, zodI18nKey("fieldTooShort"))
  .max(NOTE_TITLE_MAX_LENGTH, zodI18nKey("fieldTooLong"));

// A note as it is stored. The shape is what users already have in their browsers, so a change needs a database upgrade.
export const noteSchema = z.object({
  id: z.uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date().nullable(),
  title: noteTitleSchema,
  order: z.coerce.number().int(),
  folderId: folderIdSchema,
  note: z.string(),
  // Its text is only shown after the unlock of the device (`lib/notes/note-lock.ts`).
  isLocked: z.boolean(),
  ...appearanceSchema.shape,
});
export type Note = z.infer<typeof noteSchema>;

export const noteUpdateSchema = noteSchema
  .pick({
    note: true,
    title: true,
    icon: true,
    color: true,
    isLocked: true,
  })
  .partial()
  .extend({ id: noteSchema.shape.id });
export type NoteUpdate = z.infer<typeof noteUpdateSchema>;

export const noteTitleFormSchema = z.object({ title: noteTitleSchema });

// The search params of a new note: the folder it is created in, the top level without one, and the template it starts from:
// one of `constants/note-templates.ts`, or a note.
export const newNoteSearchSchema = z.object({
  folderId: folderIdSchema.optional().catch(undefined),
  templateId: z.string().min(1).optional().catch(undefined),
});
