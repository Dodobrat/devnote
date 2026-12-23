import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useAtomValue, useSetAtom } from "jotai";
import { ChevronRightIcon, FolderIcon, FolderOpenIcon } from "lucide-react";

import {
  BUILT_IN_FOLDERS,
  findBuiltInFolder,
} from "~/components/notes/built-in-folders";
import { ItemIcon } from "~/components/notes/item-icon";
import { SidebarMenuButton } from "~/components/ui/sidebar";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { NOTES_PAGE_SIZE } from "~/constants/query";
import type { Folder } from "~/schemas/notes/folders";
import {
  notesSelectionAtom,
  openFoldersAtom,
  setFolderOpenAtom,
} from "~/store/atoms";

import { FolderActionsMenu } from "./folder-actions-menu";
import { CHEVRON_WIDTH, FolderMenu, getIndent } from "./folder-menu";
import { LoadMoreNotes } from "./load-more-notes";
import { NoteItem } from "./note-item";
import { useNotesTree } from "./notes-tree-context";
import { openItemMenu } from "./open-item-menu";
import { SelectableFolder } from "./selectable-folder";
import { TreeRow } from "./tree-row";
import { getFolderElementId } from "./use-show-folder";

// How long a drag stays on a closed folder before it opens.
const OPEN_FOLDER_DELAY_MS = 600;

type FolderContentsProps = { folderId: string; depth: number };

export function FolderContents({ folderId, depth }: FolderContentsProps) {
  const { t } = useTranslation();
  const { tree } = useNotesTree();
  const [notesLimit, setNotesLimit] = useState(NOTES_PAGE_SIZE);
  const { folders = [], notes = [] } = tree.get(folderId) ?? {};
  const isRoot = folderId === ROOT_FOLDER_ID;

  return (
    <>
      {isRoot &&
        BUILT_IN_FOLDERS.map(({ id, label }) => (
          <TreeFolder
            key={id}
            folder={{ id, name: t(label), icon: null, color: null }}
            depth={depth}
          />
        ))}
      {folders.map((folder) => (
        <TreeFolder key={folder.id} folder={folder} depth={depth} />
      ))}
      {notes.slice(0, notesLimit).map((note) => (
        <li key={note.id}>
          <TreeRow item={{ type: "note", id: note.id, name: note.title }}>
            <NoteItem note={note} style={getIndent(depth)} />
          </TreeRow>
        </li>
      ))}
      {notes.length > notesLimit && (
        <li>
          <LoadMoreNotes
            key={notesLimit}
            onReached={() => setNotesLimit(notesLimit + NOTES_PAGE_SIZE)}
          />
        </li>
      )}
      {!isRoot && folders.length + notes.length === 0 && (
        <li
          className="py-1 text-xs text-muted-foreground"
          style={getIndent(depth)}
        >
          {t("foldersEmpty")}
        </li>
      )}
    </>
  );
}

type TreeFolderProps = {
  folder: Pick<Folder, "id" | "name" | "icon" | "color">;
  depth: number;
};

function TreeFolder({ folder, depth }: TreeFolderProps) {
  const { id, name } = folder;
  const { drop } = useNotesTree();
  const isOpen = useAtomValue(openFoldersAtom).includes(id);
  const setFolderOpen = useSetAtom(setFolderOpenAtom);
  const selection = useAtomValue(notesSelectionAtom);
  const toggleOpen = () => setFolderOpen({ id, isOpen: !isOpen });
  const openFolder = useEffectEvent(() => setFolderOpen({ id, isOpen: true }));

  const isWaitingToOpen =
    !isOpen && drop?.placement === "inside" && drop.target.id === id;
  useEffect(() => {
    if (!isWaitingToOpen) return;
    const timeout = setTimeout(openFolder, OPEN_FOLDER_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [isWaitingToOpen]);

  const OpenableIcon = isOpen ? FolderOpenIcon : FolderIcon;

  return (
    <li>
      <TreeRow item={{ type: "folder", id, name }}>
        {selection ? (
          <SelectableFolder
            folder={folder}
            depth={depth}
            selection={selection}
            isOpen={isOpen}
            onToggleOpen={toggleOpen}
          />
        ) : (
          <SidebarMenuButton
            id={getFolderElementId(id)}
            data-tree-item
            aria-expanded={isOpen}
            className="pr-9 font-medium"
            style={getIndent(depth)}
            title={name}
            onClick={toggleOpen}
            onContextMenu={openItemMenu}
          >
            {/* With the weight of the name, it tells a folder from a note, as both can have the same icon. */}
            <ChevronRightIcon
              className={cn(
                "-mr-1 text-muted-foreground transition-transform",
                isOpen && "rotate-90",
              )}
            />
            <ItemIcon
              item={folder}
              DefaultIcon={findBuiltInFolder(id)?.Icon ?? OpenableIcon}
            />
            <span>{name}</span>
          </SidebarMenuButton>
        )}
        <FolderActionsMenu
          folder={folder}
          className="absolute top-0 right-0 size-8 opacity-0 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
        />
      </TreeRow>
      {isOpen && (
        <FolderMenu name={name} depth={depth}>
          <FolderContents folderId={id} depth={depth + CHEVRON_WIDTH} />
        </FolderMenu>
      )}
    </li>
  );
}
