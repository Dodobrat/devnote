import { Link, useRouterState } from "@tanstack/react-router";
import { SquareCheckBigIcon, SquareIcon } from "lucide-react";

import { Sidebar, useSidebar } from "~/components/ui";
import {
  useBulkDeleteNotesAtom,
  useBulkDeleteNotesModeEnabledAtom,
  useExportNotesModeEnabledAtom,
  useToExportNotesAtom,
} from "~/hooks/store";
import { type NoteSchemaType } from "~/types/notes";

import { NoteActions } from "./NoteActions";

const labels = {
  pinned: "Pinned Notes",
  unpinned: "Unpinned Notes",
  search: "Search result",
};

type NotesListProps = {
  type: keyof typeof labels;
  notes: NoteSchemaType[];
};

export function NotesList({ type, notes }: NotesListProps) {
  const [bulkDeleteMode] = useBulkDeleteNotesModeEnabledAtom();
  const [exportMode] = useExportNotesModeEnabledAtom();

  if (!notes.length) return null;

  return (
    <Sidebar.Group className="group-data-[collapsible=icon]:hidden">
      <Sidebar.GroupContent>
        <Sidebar.GroupLabel>{labels[type]}</Sidebar.GroupLabel>
        <Sidebar.Menu>
          {notes.map((note) => (
            <Sidebar.MenuItem key={note.id}>
              {bulkDeleteMode && <MarkNoteForDeletion note={note} />}
              {exportMode && <MarkNoteForExport note={note} />}
              {!bulkDeleteMode && !exportMode && <NoteItem note={note} />}
            </Sidebar.MenuItem>
          ))}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  );
}

function NoteItem({ note }: { note: NoteSchemaType }) {
  const { isMobile } = useSidebar();
  const isActive = useRouterState({
    select: (s) => s.location.pathname === `/note/${note.id}`,
  });

  return (
    <>
      <Sidebar.MenuButton
        className="pr-10"
        isActive={isActive}
        title={note.title}
        render={<Link to="/note/$noteId" params={{ noteId: note.id }} />}
      >
        <span>{note.title}</span>
      </Sidebar.MenuButton>
      <NoteActions
        note={note}
        side={isMobile ? "bottom" : "right"}
        align={isMobile ? "end" : "start"}
        className="absolute top-0 right-0 opacity-0 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
      />
    </>
  );
}

function MarkNoteForDeletion({ note }: { note: NoteSchemaType }) {
  const [notesToDelete, setNotesToDelete] = useBulkDeleteNotesAtom();

  return (
    <SelectableNoteItem
      note={note}
      isSelected={notesToDelete.has(note.id)}
      onToggle={() =>
        setNotesToDelete((prev) => {
          const updated = new Set(prev);
          if (!updated.delete(note.id)) updated.add(note.id);
          return updated;
        })
      }
    />
  );
}

function MarkNoteForExport({ note }: { note: NoteSchemaType }) {
  const [notesToExport, setNotesToExport] = useToExportNotesAtom();

  return (
    <SelectableNoteItem
      note={note}
      isSelected={Boolean(notesToExport[note.id])}
      onToggle={() =>
        setNotesToExport((prev) => {
          const updated = { ...prev };
          if (updated[note.id]) {
            delete updated[note.id];
          } else {
            updated[note.id] = note;
          }
          return updated;
        })
      }
    />
  );
}

type SelectableNoteItemProps = {
  note: NoteSchemaType;
  isSelected: boolean;
  onToggle: () => void;
};

function SelectableNoteItem({
  note,
  isSelected,
  onToggle,
}: SelectableNoteItemProps) {
  return (
    <Sidebar.MenuButton
      aria-pressed={isSelected}
      title={note.title}
      onClick={onToggle}
    >
      {isSelected ? <SquareCheckBigIcon /> : <SquareIcon />}
      <span>{note.title}</span>
    </Sidebar.MenuButton>
  );
}
