import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { pointerIntersection } from "@dnd-kit/collision";
import { useDraggable, useDroppable } from "@dnd-kit/react";
import { cn } from "cn";
import { useAtomValue, useSetAtom } from "jotai";
import {
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  PinIcon,
} from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { SidebarMenu, SidebarMenuButton } from "~/components/ui/sidebar";
import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import { KEYS } from "~/constants/keyboard";
import { NOTES_PAGE_SIZE } from "~/constants/query";
import {
  findSiblings,
  isBuiltInFolder,
  listNoteIdsInFolder,
} from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";
import {
  type NotesSelection,
  notesSelectionAtom,
  openFoldersAtom,
  setFolderOpenAtom,
} from "~/store/atoms";

import { FolderActionsMenu } from "./folder-actions-menu";
import { LoadMoreNotes } from "./load-more-notes";
import { NoteItem } from "./note-item";
import { type NamedTreeItem, useNotesTree } from "./notes-tree-context";
import { SelectionIcon } from "./selection-icon";
import { getFolderElementId } from "./use-show-folder";

// How long a drag stays on a closed folder before it opens.
const OPEN_FOLDER_DELAY_MS = 600;

// In rem, as every `depth` here. Padding instead of a margin: the item stays as wide as the sidebar, so there is no gap beside it to drop on.
export const getIndent = (depth: number) => ({
  paddingInlineStart: `${0.5 + depth}rem`,
});

// The room of a folder's chevron, so the icons of its notes and folders are in one line.
const CHEVRON_WIDTH = 1.25;

// How much further in than the folder its contents are.
const FOLDER_INDENT = 0.5;

type FolderContentsProps = { folderId: string; depth: number };

export function FolderContents({ folderId, depth }: FolderContentsProps) {
  const { t } = useTranslation();
  const { tree } = useNotesTree();
  const [notesLimit, setNotesLimit] = useState(NOTES_PAGE_SIZE);
  const { folders = [], notes = [] } = tree.get(folderId) ?? {};
  const isRoot = folderId === ROOT_FOLDER_ID;

  return (
    <>
      {isRoot && (
        <TreeFolder
          folder={{
            id: PINNED_FOLDER_ID,
            name: t("notesPinned"),
            icon: null,
            color: null,
          }}
          depth={depth}
        />
      )}
      {folders.map((folder) => (
        <TreeFolder key={folder.id} folder={folder} depth={depth} />
      ))}
      {notes.slice(0, notesLimit).map((note) => (
        <li key={note.id}>
          <TreeRow item={{ type: "note", id: note.id, name: note.title }}>
            <NoteItem note={note} style={getIndent(depth + CHEVRON_WIDTH)} />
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
          style={getIndent(depth + CHEVRON_WIDTH)}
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
              DefaultIcon={id === PINNED_FOLDER_ID ? PinIcon : OpenableIcon}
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
          <FolderContents folderId={id} depth={depth + FOLDER_INDENT} />
        </FolderMenu>
      )}
    </li>
  );
}

// What is in the folder with this name and depth, along a line.
export function FolderMenu({
  name,
  depth,
  children,
}: React.PropsWithChildren<{ name: string; depth: number }>) {
  return (
    <SidebarMenu
      aria-label={name}
      // The line goes down from the middle of the folder's first icon, over the background of the items.
      className="relative pt-1 before:pointer-events-none before:absolute before:inset-y-0 before:left-(--folder-line) before:z-10 before:w-px before:bg-sidebar-border"
      style={{ "--folder-line": `${1 + depth}rem` } as React.CSSProperties}
    >
      {children}
    </SidebarMenu>
  );
}

// While notes are picked for a bulk action: picks every note in the folder, and in the folders inside it.
function SelectableFolder({
  folder: { id, name },
  depth,
  selection,
  isOpen,
  onToggleOpen,
}: TreeFolderProps & {
  selection: NotesSelection;
  isOpen: boolean;
  onToggleOpen: () => void;
}) {
  const { t } = useTranslation();
  const { tree } = useNotesTree();
  const setSelection = useSetAtom(notesSelectionAtom);

  const noteIds = listNoteIdsInFolder({ tree, folderId: id });
  const isEmpty = noteIds.length === 0;
  const isSelected =
    !isEmpty && noteIds.every((noteId) => selection.ids.has(noteId));
  const isPartlySelected =
    !isSelected && noteIds.some((noteId) => selection.ids.has(noteId));

  const toggleNotes = () => {
    if (isEmpty) return;
    const ids = new Set(selection.ids);
    for (const noteId of noteIds) {
      if (isSelected) ids.delete(noteId);
      else ids.add(noteId);
    }
    setSelection({ ...selection, ids });
  };

  const checked = isPartlySelected ? "mixed" : isSelected;

  return (
    <>
      <button
        type="button"
        data-folder-toggle
        aria-label={t("foldersToggle", { name })}
        aria-expanded={isOpen}
        className="absolute inset-y-0 flex w-6 items-center justify-center rounded-md text-muted-foreground ring-sidebar-ring outline-hidden hover:text-sidebar-accent-foreground focus-visible:ring-2"
        // Around where the chevron is when no notes are picked.
        style={{ insetInlineStart: `${0.25 + depth}rem` }}
        onClick={onToggleOpen}
      >
        <ChevronRightIcon
          className={cn("size-4 transition-transform", isOpen && "rotate-90")}
        />
      </button>
      <SidebarMenuButton
        id={getFolderElementId(id)}
        data-tree-item
        aria-expanded={isOpen}
        aria-pressed={checked}
        aria-disabled={isEmpty}
        className="pr-9 font-medium"
        style={getIndent(depth + CHEVRON_WIDTH)}
        title={name}
        onClick={toggleNotes}
      >
        <SelectionIcon action={selection.action} checked={checked} />
        <span>{name}</span>
      </SidebarMenuButton>
    </>
  );
}

// What a note and a folder have in common: they are dragged, dropped on, and moved with Alt and the arrows. Not the `li`,
// which for a folder has everything in the folder in it.
function TreeRow({
  item,
  children,
}: React.PropsWithChildren<{ item: NamedTreeItem }>) {
  const { tree, drop, onMove } = useNotesTree();
  const isSelecting = useAtomValue(notesSelectionAtom) !== null;
  const canMove = !isSelecting && !isBuiltInFolder(item.id);

  const id = `${item.type}:${item.id}`;
  const { ref: draggableRef, isDragSource } = useDraggable({
    id,
    data: { item },
    disabled: !canMove,
  });
  const { ref: droppableRef } = useDroppable({
    id,
    data: { item },
    collisionDetector: pointerIntersection,
  });
  const isDropTarget =
    drop?.target.type === item.type && drop.target.id === item.id;

  const moveWithKeys = (event: React.KeyboardEvent<HTMLElement>) => {
    const { key, altKey, target, currentTarget } = event;
    const step = { [KEYS.arrowUp]: -1, [KEYS.arrowDown]: 1 }[key];
    if (!altKey || !step || !canMove) return;
    // React also sends the keys of the item's open menu and dialogs here.
    if (!(target instanceof Node && currentTarget.contains(target))) return;
    event.preventDefault();
    const siblings = findSiblings({ tree, item });
    if (!siblings) return;
    const index = siblings.ids.indexOf(item.id) + step;
    if (index >= 0 && index < siblings.ids.length)
      void onMove({ item, folderId: siblings.folderId, index });
  };

  return (
    <div
      ref={(element) => {
        draggableRef(element);
        droppableRef(element);
      }}
      onKeyDown={moveWithKeys}
      className={cn(
        "group/menu-item relative rounded-md",
        isDragSource && "opacity-50",
        isDropTarget &&
          drop.placement === "inside" &&
          "bg-sidebar-accent ring-1 ring-sidebar-ring",
      )}
    >
      {children}
      {isDropTarget && drop.placement !== "inside" && (
        <span
          className={cn(
            "pointer-events-none absolute inset-x-0 h-0.5 bg-primary",
            drop.placement === "before" ? "-top-px" : "-bottom-px",
          )}
        />
      )}
    </div>
  );
}
