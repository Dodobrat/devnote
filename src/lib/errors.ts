import type { ParseKeysWithoutVariables } from "i18next";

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
