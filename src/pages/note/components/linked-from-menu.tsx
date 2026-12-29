import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Link2Icon, StickyNoteIcon } from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { ItemIcon } from "~/components/notes/item-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "~/components/ui/dropdown-menu";
import { listLinkingNotes } from "~/lib/notes/note-links";
import { notesQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

// The notes with a link to this one. Nothing when there are none.
export function LinkedFromMenu({ noteId }: { noteId: Note["id"] }) {
  const { t } = useTranslation();
  // Not suspense: a note can be read and written without them.
  const { data: notes = [] } = useQuery(notesQueryOptions());
  // What a locked note links to is a part of its text.
  const linkingNotes = listLinkingNotes({ notes, ids: [noteId] }).filter(
    ({ isLocked }) => !isLocked,
  );

  if (linkingNotes.length === 0) return null;
  const label = t("noteLinkedFrom", { count: linkingNotes.length });
  return (
    <DropdownMenu>
      <IconMenuTrigger label={label}>
        <Link2Icon />
      </IconMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {linkingNotes.map((note) => (
            <DropdownMenuItem
              key={note.id}
              render={<Link to="/note/$noteId" params={{ noteId: note.id }} />}
            >
              <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
              <span className="truncate">{note.title}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
