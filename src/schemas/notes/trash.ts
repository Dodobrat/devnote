import z from "zod";

import { noteSchema, storedNoteSchema } from "./notes";

// A deleted note as it is stored: the note as it was, with its folder and its place in it, for when it is restored.
export const trashedNoteSchema = noteSchema.extend({ deletedAt: z.date() });
export type TrashedNote = z.infer<typeof trashedNoteSchema>;

// For reading one, as `storedNoteSchema`.
export const storedTrashedNoteSchema = storedNoteSchema.extend({
  deletedAt: trashedNoteSchema.shape.deletedAt.catch(() => new Date()),
}) satisfies z.ZodType<TrashedNote>;
