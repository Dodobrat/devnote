import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { useAtom } from "jotai";
import { LockIcon, StickyNoteIcon } from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import { SidebarMenuButton, useSidebar } from "~/components/ui/sidebar";
import { createNoteLink, setDraggedLink } from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";
import { type NotesSelection, notesSelectionAtom } from "~/store/atoms";

import { HighlightedText } from "../highlighted-text";
import { openItemMenu } from "./open-item-menu";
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
        className={cn("pr-9", note.isLocked && "pointer-coarse:pr-16")}
        style={style}
        title={note.title}
        // In the search results, which are dragged by the browser. In the tree dnd-kit does it (`drag-note-to-text.ts`).
        onDragStart={({ dataTransfer, currentTarget }) => {
          setDraggedLink({
            data: dataTransfer,
            id: note.id,
            link: createNoteLink(note),
          });
          // Instead of the address. The text shows the link itself.
          const icon = currentTarget.querySelector("svg");
          if (icon) dataTransfer.setDragImage(icon, 0, 0);
        }}
        onContextMenu={openItemMenu}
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
        className="peer/actions absolute top-0 right-0 size-8 opacity-0 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
      />
      {/* Makes room for the button of the menu while that shows. On a touch screen it always does. */}
      {note.isLocked && (
        <NoteLockIcon className="group-hover/menu-item:opacity-0 peer-focus-visible/actions:opacity-0 peer-data-popup-open/actions:opacity-0 pointer-coarse:right-8 pointer-coarse:opacity-100!" />
      )}
    </>
  );
}

function NoteLockIcon({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      role="img"
      aria-label={t("noteLockedTitle")}
      className={cn(
        "pointer-events-none absolute top-0 right-0 flex size-8 items-center justify-center text-muted-foreground",
        className,
      )}
    >
      <LockIcon className="size-4" />
    </span>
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
    <>
      <SidebarMenuButton
        data-tree-item
        className={cn(note.isLocked && "pr-9")}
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
      {note.isLocked && <NoteLockIcon />}
    </>
  );
}
