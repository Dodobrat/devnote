import { useMutation, useQueryClient } from "@tanstack/react-query";

import { moveTreeItem } from "~/lib/notes/move-tree-item";
import { folderQueryKeys } from "~/queries/notes/folders";
import { noteQueryKeys } from "~/queries/notes/notes";

export function useMoveTreeItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: moveTreeItem,
    // One move after the other, as each counts on where the last one left things.
    scope: { id: "move-tree-item" },
    onSuccess: (_, { item }) =>
      queryClient.invalidateQueries({
        queryKey:
          item.type === "note" ? noteQueryKeys.all() : folderQueryKeys.all(),
      }),
  });
}
