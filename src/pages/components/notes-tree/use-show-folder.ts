import { flushSync } from "react-dom";
import { useSetAtom } from "jotai";

import { getFolderPath } from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";
import { notesSearchAtom, setFolderOpenAtom } from "~/store/atoms";

import { useOpenSidebar } from "../sidebar/use-open-sidebar";

export const getFolderElementId = (id: Folder["id"]) => `folder-${id}`;

// Goes to a found folder in the tree of the sidebar, with the folder and those it is in open.
export function useShowFolder() {
  const openSidebar = useOpenSidebar();
  const setNotesSearch = useSetAtom(notesSearchAtom);
  const setFolderOpen = useSetAtom(setFolderOpenAtom);

  return ({
    folder,
    folders,
  }: {
    folder: Pick<Folder, "id">;
    folders: readonly Folder[];
  }) => {
    // Rendered at once, so the folder is there to get the focus.
    flushSync(() => {
      setNotesSearch("");
      // The folder too: the path is empty for the pinned notes, and unknown when a folder in it is gone.
      for (const { id } of [
        ...(getFolderPath({ folders, id: folder.id }) ?? []),
        folder,
      ])
        setFolderOpen({ id, isOpen: true });
      openSidebar();
    });
    document.getElementById(getFolderElementId(folder.id))?.focus();
  };
}
