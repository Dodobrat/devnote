import z from "zod";

import { ROOT_FOLDER_ID } from "~/constants/folders";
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

const repairTitle = (title: unknown) => {
  const text = typeof title === "string" ? title.trim() : "";
  return text.length > NOTE_TITLE_MAX_LENGTH
    ? text.slice(0, NOTE_TITLE_MAX_LENGTH).trim()
    : `Note ${text}`.trim();
};

// For reading a note. A value that does not fit `noteSchema`, as after a missed upgrade, is replaced, so one bad note is still
// shown and never keeps the others from being read. The stored note stays as it is until the user changes it.
export const storedNoteSchema = z.object({
  id: z.string(),
  createdAt: noteSchema.shape.createdAt.catch(() => new Date(0)),
  updatedAt: noteSchema.shape.updatedAt.catch(null),
  title: noteTitleSchema.catch(({ value }) => repairTitle(value)),
  order: noteSchema.shape.order.catch(0),
  folderId: folderIdSchema.catch(ROOT_FOLDER_ID),
  note: z.string().catch(({ value }) => String(value ?? "")),
  isLocked: z.boolean().catch(({ value }) => Boolean(value)),
  icon: appearanceSchema.shape.icon.catch(null),
  color: appearanceSchema.shape.color.catch(null),
}) satisfies z.ZodType<Note>;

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

export const noteTitleFormSchema = z.object({ name: noteTitleSchema });

// The search params of a new note: the folder it is created in, the top level without one, and the template it starts from:
// one of `constants/note-templates.ts`, or a note.
export const newNoteSearchSchema = z.object({
  folderId: folderIdSchema.optional().catch(undefined),
  templateId: z.string().min(1).optional().catch(undefined),
});
