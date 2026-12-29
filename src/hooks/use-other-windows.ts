import { useEffect } from "react";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";

import { listenToOtherWindows, type StoreName } from "~/api/database";
import { folderQueryKeys } from "~/queries/notes/folders";
import { imageQueryKeys } from "~/queries/notes/images";
import { noteQueryKeys } from "~/queries/notes/notes";
import { trashQueryKeys } from "~/queries/notes/trash";

// Without the activity: its page always reads it again when it opens.
const QUERY_KEYS: Partial<Record<StoreName, QueryKey>> = {
  notes: noteQueryKeys.all(),
  folders: folderQueryKeys.all(),
  trash: trashQueryKeys.all(),
};

// Shows what is changed in the other tabs and windows of the app.
export function useOtherWindows() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const controller = new AbortController();
    listenToOtherWindows({
      signal: controller.signal,
      onChange: (storeNames) => {
        for (const storeName of storeNames) {
          const queryKey = QUERY_KEYS[storeName];
          if (queryKey) void queryClient.invalidateQueries({ queryKey });
        }
        // An image never changes, but one that was missing can be there now.
        if (storeNames.includes("images"))
          void queryClient.invalidateQueries({
            queryKey: imageQueryKeys.all(),
            predicate: ({ state }) => state.data === null,
          });
      },
    });
    return () => controller.abort();
  }, [queryClient]);
}
