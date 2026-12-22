import type { TFunction } from "i18next";
import { ZodError } from "zod";

import { StorageError } from "~/lib/errors";

export function normalizeError(error: unknown, t: TFunction): string {
  if (error instanceof StorageError) return t(error.translationKey);
  if (error instanceof ZodError) return t("errorInvalidData");

  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : "";

  return message || t("error");
}
