import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useSetAtom } from "jotai";
import { ChevronRightIcon } from "lucide-react";

import { SidebarMenuButton } from "~/components/ui/sidebar";
import { listNoteIdsInFolder } from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";
import { type NotesSelection, notesSelectionAtom } from "~/store/atoms";

import { CHEVRON_WIDTH, getIndent } from "./folder-menu";
import { useNotesTree } from "./notes-tree-context";
import { openItemMenu } from "./open-item-menu";
import { SelectionIcon } from "./selection-icon";
import { getFolderElementId } from "./use-show-folder";

// While notes are picked for a bulk action: picks every note in the folder, and in the folders inside it.
export function SelectableFolder({
  folder: { id, name },
  depth,
  selection,
  isOpen,
  onToggleOpen,
}: {
  folder: Pick<Folder, "id" | "name">;
  depth: number;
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
        onContextMenu={openItemMenu}
      >
        <SelectionIcon action={selection.action} checked={checked} />
        <span>{name}</span>
      </SidebarMenuButton>
    </>
  );
}
