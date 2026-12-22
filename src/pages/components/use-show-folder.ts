import { flushSync } from "react-dom";
import { useSetAtom } from "jotai";

import { useSidebar } from "~/components/ui/sidebar";
import { getFolderPath } from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";
import { notesSearchAtom, setFolderOpenAtom } from "~/store/atoms";

export const getFolderElementId = (id: Folder["id"]) => `folder-${id}`;

// Goes to a found folder in the tree of the sidebar, with the folder and those it is in open.
export function useShowFolder() {
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  const setNotesSearch = useSetAtom(notesSearchAtom);
  const setFolderOpen = useSetAtom(setFolderOpenAtom);

  return ({
    folder,
    folders,
  }: {
    folder: Folder;
    folders: readonly Folder[];
  }) => {
    // Rendered at once, so the folder is there to get the focus.
    flushSync(() => {
      setNotesSearch("");
      for (const { id } of getFolderPath({ folders, id: folder.id }) ?? [
        folder,
      ])
        setFolderOpen({ id, isOpen: true });
      if (isMobile) setOpenMobile(true);
      else setOpen(true);
    });
    document.getElementById(getFolderElementId(folder.id))?.focus();
  };
}
