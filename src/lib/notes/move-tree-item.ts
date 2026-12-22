import { foldersApi } from "~/api/notes/folders";
import { notesApi } from "~/api/notes/notes";

import type { TreeItem } from "./note-tree";

// Moves a note or a folder. `index` counts its own kind in the new folder, without the moved one.
export function moveTreeItem({
  item: { type, id },
  folderId,
  index,
}: {
  item: TreeItem;
  folderId: string;
  index: number;
}) {
  return type === "note"
    ? notesApi.move({ id, folderId, index })
    : foldersApi.move({ id, parentId: folderId, index });
}
