import z from "zod";

// Stored with the notes and folders that use them: a value that is renamed or removed needs a database upgrade.
export const itemIconSchema = z.enum([
  "archive",
  "book",
  "bookmark",
  "briefcase",
  "bug",
  "calendar",
  "code",
  "database",
  "globe",
  "home",
  "key",
  "lightbulb",
  "list",
  "rocket",
  "server",
  "star",
  "terminal",
  "users",
]);
export type ItemIcon = z.infer<typeof itemIconSchema>;

export const itemColorSchema = z.enum([
  "red",
  "orange",
  "green",
  "teal",
  "blue",
  "violet",
  "pink",
]);
export type ItemColor = z.infer<typeof itemColorSchema>;

// How a note or a folder looks in the lists. `null` is the look of one the user did not change.
export const appearanceSchema = z.object({
  icon: itemIconSchema.nullable(),
  color: itemColorSchema.nullable(),
});
export type Appearance = z.infer<typeof appearanceSchema>;
