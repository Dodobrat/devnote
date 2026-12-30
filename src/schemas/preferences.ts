import z from "zod";

import { SIDEBAR_MAX_WIDTH, SIDEBAR_MIN_WIDTH } from "~/constants/sidebar";

// The values kept in localStorage; what is read back is checked against these.
export const themeSchema = z.enum(["light", "dark", "system"]);
export type Theme = z.infer<typeof themeSchema>;
export type ResolvedTheme = Exclude<Theme, "system">;
// The look of the app apart from its colors: corners, font, borders and shadows.
export const styleSchema = z.enum([
  "default",
  "terminal",
  "blueprint",
  "notebook",
  "desktop",
  "chalkboard",
]);
export type Style = z.infer<typeof styleSchema>;
export const paletteSchema = z.enum([
  "neutral",
  "ocean",
  "forest",
  "sepia",
  "lavender",
  "rose",
]);
export type Palette = z.infer<typeof paletteSchema>;
export const sidebarOpenSchema = z.boolean();
export const sidebarWidthSchema = z
  .number()
  .min(SIDEBAR_MIN_WIDTH)
  .max(SIDEBAR_MAX_WIDTH);
export const sidebarSideSchema = z.enum(["left", "right"]);
export type SidebarSide = z.infer<typeof sidebarSideSchema>;
export const installButtonSchema = z.boolean();
export const openFoldersSchema = z.array(z.string());
export const autosaveSchema = z.boolean();
export const containedWidthSchema = z.boolean();
export const contentsSchema = z.boolean();
export const lastOpenedNoteSchema = z.string();
export const numberedNotesSchema = z.array(z.string());
export const hiddenContentsNotesSchema = z.array(z.string());
export const passkeyIdSchema = z.string();
// In milliseconds, as `Date.now()`.
export const timestampSchema = z.number().nonnegative();
