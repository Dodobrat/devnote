import { atomWithStorage, createJSONStorage } from "jotai/utils";
import type z from "zod";

import { getWebStorageValue } from "~/lib/utils";

// Plain `atomWithStorage` takes whatever localStorage holds when it mounts and when another tab writes, even if its
// initial value was checked. Here every read is checked against `schema`, and `defaultValue` replaces a bad one.
// (Jotai's `withStorageValidator` covers the reads but not the other-tab updates.)
export function atomWithValidatedStorage<T>(
  key: string,
  schema: z.ZodType<T>,
  defaultValue: T,
) {
  const jsonStorage = createJSONStorage<T>(() => localStorage);
  const getItem = () => getWebStorageValue(key, schema, defaultValue);

  return atomWithStorage(
    key,
    defaultValue,
    {
      ...jsonStorage,
      getItem,
      subscribe: (_key, callback, initialValue) =>
        jsonStorage.subscribe?.(key, () => callback(getItem()), initialValue) ??
        (() => {}),
    },
    { getOnInit: true },
  );
}
