import z from "zod";

import { zodI18nKey } from "~/lib/zod-error-map";

const TITLE_MIN_LENGTH = 2;
const TITLE_MAX_LENGTH = 100;

const countSchema = z.number().int();

// IndexedDB cannot index booleans, so the flags are stored as 0 or 1.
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
  isPinned: flagSchema,
  isProtected: flagSchema,
  note: z.string(),
  tags: z.array(z.string().min(1)),
});
export type Note = z.infer<typeof noteSchema>;

export const noteUpdateSchema = noteSchema
  .pick({ isProtected: true, note: true, title: true, tags: true })
  .partial()
  .extend({ id: noteSchema.shape.id });
export type NoteUpdate = z.infer<typeof noteUpdateSchema>;

export const notesPageSchema = z.object({
  notes: z.array(noteSchema),
  // Where the next page starts; `null` on the last one.
  nextCursor: countSchema.nullable(),
});
export type NotesPage = z.infer<typeof notesPageSchema>;

export const noteTitleFormSchema = z.object({ title: noteTitleSchema });
