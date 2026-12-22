import z from "zod";

// The values kept in localStorage; what is read back is checked against these.
export const themeSchema = z.enum(["light", "dark", "system"]);
export type Theme = z.infer<typeof themeSchema>;
export type ResolvedTheme = Exclude<Theme, "system">;
export const sidebarOpenSchema = z.boolean();
export const installButtonSchema = z.boolean();
export const openFoldersSchema = z.array(z.string());
export const autosaveSchema = z.boolean();
export const containedWidthSchema = z.boolean();
export const lastOpenedNoteSchema = z.string();
