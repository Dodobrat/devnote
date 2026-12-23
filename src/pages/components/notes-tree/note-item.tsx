import { Link } from "@tanstack/react-router";
import { useAtom } from "jotai";
import { StickyNoteIcon } from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import { SidebarMenuButton, useSidebar } from "~/components/ui/sidebar";
import { createNoteLink, NOTE_LINK_DRAG_TYPE } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";
import { type NotesSelection, notesSelectionAtom } from "~/store/atoms";

import { HighlightedText } from "../highlighted-text";
import { SelectionIcon } from "./selection-icon";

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
      action={selection.action}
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
        // In the search results, which are dragged by the browser. In the tree dnd-kit does it (`drag-note-to-text.ts`).
        onDragStart={({ dataTransfer }) =>
          dataTransfer.setData(NOTE_LINK_DRAG_TYPE, createNoteLink(note))
        }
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
  action,
  isSelected,
  onToggle,
}: NoteItemProps &
  Pick<NotesSelection, "action"> & {
    isSelected: boolean;
    onToggle: () => void;
  }) {
  return (
    <SidebarMenuButton
      data-tree-item
      style={style}
      aria-pressed={isSelected}
      title={note.title}
      onClick={onToggle}
    >
      <SelectionIcon action={action} checked={isSelected} />
      <span>
        <HighlightedText text={note.title} search={search} />
      </span>
    </SidebarMenuButton>
  );
}
