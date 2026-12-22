import { Link } from "@tanstack/react-router";
import { useAtom } from "jotai";
import { SquareCheckBigIcon, SquareIcon, StickyNoteIcon } from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";
import type { Note } from "~/schemas/notes/notes";
import { notesSelectionAtom } from "~/store/atoms";

// Notes without their folders.
export function NotesList({ notes }: { notes: readonly Note[] }) {
  return (
    <SidebarMenu>
      {notes.map((note) => (
        <SidebarMenuItem key={note.id}>
          <NoteItem note={note} />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

type NoteItemProps = { note: Note } & Pick<
  React.ComponentProps<typeof SidebarMenuButton>,
  "style"
>;

// A link to the note, or a toggle while notes are picked for a bulk action.
export function NoteItem({ note, style }: NoteItemProps) {
  const [selection, setSelection] = useAtom(notesSelectionAtom);

  if (!selection) return <NoteLink note={note} style={style} />;

  const toggleNote = () => {
    const ids = new Set(selection.ids);
    if (!ids.delete(note.id)) ids.add(note.id);
    setSelection({ ...selection, ids });
  };

  return (
    <SelectableNote
      note={note}
      style={style}
      isSelected={selection.ids.has(note.id)}
      onToggle={toggleNote}
    />
  );
}

function NoteLink({ note, style }: NoteItemProps) {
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
        <span>{note.title}</span>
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
      <span>{note.title}</span>
    </SidebarMenuButton>
  );
}
