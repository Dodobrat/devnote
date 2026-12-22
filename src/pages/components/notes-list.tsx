import { Link, useMatchRoute } from "@tanstack/react-router";
import { useAtom } from "jotai";
import { SquareCheckBigIcon, SquareIcon } from "lucide-react";

import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";
import type { Note } from "~/schemas/notes/notes";
import { notesSelectionAtom } from "~/store/atoms";

export function NotesList({ notes }: { notes: readonly Note[] }) {
  const [selection, setSelection] = useAtom(notesSelectionAtom);

  const toggleNote = (id: Note["id"]) => {
    if (!selection) return;
    const ids = new Set(selection.ids);
    if (!ids.delete(id)) ids.add(id);
    setSelection({ ...selection, ids });
  };

  return (
    <SidebarMenu>
      {notes.map((note) => (
        <SidebarMenuItem key={note.id}>
          {selection ? (
            <SelectableNote
              note={note}
              isSelected={selection.ids.has(note.id)}
              onToggle={() => toggleNote(note.id)}
            />
          ) : (
            <NoteLink note={note} />
          )}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function NoteLink({ note }: { note: Note }) {
  const { isMobile } = useSidebar();
  const matchRoute = useMatchRoute();
  const linkProps = {
    to: "/note/$noteId",
    params: { noteId: note.id },
  } as const;

  return (
    <>
      <SidebarMenuButton
        className="pr-9"
        isActive={Boolean(matchRoute(linkProps))}
        title={note.title}
        render={<Link {...linkProps} />}
      >
        <span>{note.title}</span>
      </SidebarMenuButton>
      <NoteActionsMenu
        note={note}
        side={isMobile ? "bottom" : "right"}
        align={isMobile ? "end" : "start"}
        className="absolute top-0 right-0 opacity-0 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
      />
    </>
  );
}

function SelectableNote({
  note,
  isSelected,
  onToggle,
}: {
  note: Note;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const Icon = isSelected ? SquareCheckBigIcon : SquareIcon;

  return (
    <SidebarMenuButton
      aria-pressed={isSelected}
      title={note.title}
      onClick={onToggle}
    >
      <Icon />
      <span>{note.title}</span>
    </SidebarMenuButton>
  );
}
