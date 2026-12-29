import z from "zod";

// What was done on one day, by its date where the user is.
export const activityDaySchema = z.object({
  date: z.iso.date(),
  // The notes created or edited that day. Some can be deleted since. Any text, as the id of a stored note can be.
  noteIds: z.array(z.string()),
  // How long the app was used.
  seconds: z.number().int().nonnegative(),
});
export type ActivityDay = z.infer<typeof activityDaySchema>;
