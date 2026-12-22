import z from "zod";

import { zodI18nKey } from "~/lib/zod-error-map";

import { noteTitleSchema } from "./notes";

export function createTagFormSchema(existingTags: readonly string[]) {
  return z.object({
    name: noteTitleSchema.refine(
      (name) => !existingTags.includes(name),
      zodI18nKey("tagsNameTaken"),
    ),
  });
}
