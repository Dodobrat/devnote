import type { ParseKeysWithoutVariables, TFunction } from "i18next";
import { ZodError } from "zod";

type StorageErrorKey = Extract<
  ParseKeysWithoutVariables,
  `errorStorage${string}`
>;

// A request the local database refuses. It carries the translation key of what to tell the user.
export class StorageError extends Error {
  readonly translationKey: StorageErrorKey;

  constructor(translationKey: StorageErrorKey) {
    super(translationKey);
    this.name = "StorageError";
    this.translationKey = translationKey;
  }
}

// What the browser says when the user cancels the unlock of the device, and also when there is no passkey any more.
const NOT_ALLOWED_ERROR = "NotAllowedError";

export function normalizeError(error: unknown, t: TFunction): string {
  if (error instanceof StorageError) return t(error.translationKey);
  if (error instanceof ZodError) return t("errorInvalidData");
  if (error instanceof DOMException && error.name === NOT_ALLOWED_ERROR)
    return t("errorNotUnlocked");

  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : "";

  return message || t("error");
}
