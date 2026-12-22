import { useMutation, useQueryClient } from "@tanstack/react-query";

import { foldersApi } from "~/api/notes/folders";
import { notesApi } from "~/api/notes/notes";
import type { TreeItem } from "~/lib/notes/note-tree";
import { folderQueryKeys } from "~/queries/notes/folders";
import { noteQueryKeys } from "~/queries/notes/notes";

// Moves a note or a folder. `index` counts its own kind in the new folder, without the moved one.
const moveTreeItem = ({
  item: { type, id },
  folderId,
  index,
}: {
  item: TreeItem;
  folderId: string;
  index: number;
}) =>
  type === "note"
    ? notesApi.move({ id, folderId, index })
    : foldersApi.move({ id, parentId: folderId, index });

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
