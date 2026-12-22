import { Link } from "@tanstack/react-router";
import { useAtom } from "jotai";
import {
  FolderIcon,
  SquareCheckBigIcon,
  SquareIcon,
  StickyNoteIcon,
} from "lucide-react";

import { HighlightedText } from "~/components/highlighted-text";
import { ItemIcon } from "~/components/notes/item-icon";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";
import { notesSelectionAtom } from "~/store/atoms";

// What a search found, without the tree.
export function FoundItemsList({
  folders,
  notes,
  search,
  onFolderPick,
}: {
  folders: readonly Folder[];
  notes: readonly Note[];
  search: string;
  onFolderPick: (folder: Folder) => void;
}) {
  return (
    <SidebarMenu>
      {folders.map((folder) => (
        <SidebarMenuItem key={folder.id}>
          <SidebarMenuButton
            className="font-medium"
            title={folder.name}
            onClick={() => onFolderPick(folder)}
          >
            <ItemIcon item={folder} DefaultIcon={FolderIcon} />
            <span>
              <HighlightedText text={folder.name} search={search} />
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
      {notes.map((note) => (
        <SidebarMenuItem key={note.id}>
          <NoteItem note={note} search={search} />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

// `search` is the text to highlight in the title.
type NoteItemProps = { note: Note; search?: string } & Pick<
  React.ComponentProps<typeof SidebarMenuButton>,
  "style"
>;

// A link to the note, or a toggle while notes are picked for a bulk action.
export function NoteItem({ note, search, style }: NoteItemProps) {
  const [selection, setSelection] = useAtom(notesSelectionAtom);

  if (!selection) return <NoteLink note={note} search={search} style={style} />;

  const toggleNote = () => {
    const ids = new Set(selection.ids);
    if (!ids.delete(note.id)) ids.add(note.id);
    setSelection({ ...selection, ids });
  };

  return (
    <SelectableNote
      note={note}
      search={search}
      style={style}
      isSelected={selection.ids.has(note.id)}
      onToggle={toggleNote}
    />
  );
}

function NoteLink({ note, search = "", style }: NoteItemProps) {
  const { isMobile } = useSidebar();
  const linkProps = {
    to: "/note/$noteId",
    params: { noteId: note.id },
  } as const;

  return (
    <>
      <SidebarMenuButton
        data-tree-item
        className="pr-9"
        style={style}
        title={note.title}
        // Not `useMatchRoute`: it renders every note again on each navigation, the link only when it becomes active or stops.
        render={<Link {...linkProps} activeProps={{ "data-active": "" }} />}
      >
        <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
        <span>
          <HighlightedText text={note.title} search={search} />
        </span>
      </SidebarMenuButton>
      <NoteActionsMenu
        note={note}
        side={isMobile ? "bottom" : "right"}
        align={isMobile ? "end" : "start"}
        className="absolute top-0 right-0 size-8 opacity-0 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
      />
    </>
  );
}

function SelectableNote({
  note,
  search = "",
  style,
  isSelected,
  onToggle,
}: NoteItemProps & {
  isSelected: boolean;
  onToggle: () => void;
}) {
  const Icon = isSelected ? SquareCheckBigIcon : SquareIcon;

  return (
    <SidebarMenuButton
      data-tree-item
      style={style}
      aria-pressed={isSelected}
      title={note.title}
      onClick={onToggle}
    >
      <Icon />
      <span>
        <HighlightedText text={note.title} search={search} />
      </span>
    </SidebarMenuButton>
  );
}
