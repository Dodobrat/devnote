import z from "zod";

import { zodI18nKey } from "~/lib/zod-error-map";

import { appearanceSchema } from "./appearance";

export const FOLDER_NAME_MAX_LENGTH = 100;

// A folder the user made, or one of `constants/folders.ts`.
export const folderIdSchema = z.string().min(1);

const folderNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(FOLDER_NAME_MAX_LENGTH, zodI18nKey("fieldTooLong"));

// A folder as it is stored. The shape is what users already have in their browsers, so a change needs a database upgrade.
export const folderSchema = z.object({
  id: z.uuid(),
  name: folderNameSchema,
  parentId: folderIdSchema,
  order: z.number().int(),
  ...appearanceSchema.shape,
});
export type Folder = z.infer<typeof folderSchema>;

export const folderUpdateSchema = folderSchema
  .pick({ name: true, icon: true, color: true })
  .partial()
  .extend({ id: folderSchema.shape.id });
export type FolderUpdate = z.infer<typeof folderUpdateSchema>;

export const folderNameFormSchema = z.object({ name: folderNameSchema });
