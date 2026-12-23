import z from "zod";

import { noteSchema } from "./notes";

// What was done on one day, by its date where the user is.
export const activityDaySchema = z.object({
  date: z.iso.date(),
  // The notes created or edited that day. Some can be deleted since.
  noteIds: z.array(noteSchema.shape.id),
  // How long the app was used.
  seconds: z.number().int().nonnegative(),
});
export type ActivityDay = z.infer<typeof activityDaySchema>;
