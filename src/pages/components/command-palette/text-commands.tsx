import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSetAtom } from "jotai";
import { StickyNoteIcon } from "lucide-react";

import { QueryError } from "~/components/feedback/query-error";
import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { CommandGroup, CommandItem } from "~/components/ui/command";
import { findInNotes } from "~/lib/notes/note-search";
import { notesQueryOptions } from "~/queries/notes/notes";
import { foundTextAtom } from "~/store/atoms";

import { HighlightedText } from "../highlighted-text";

// As in the quick search of VS Code.
export const TEXTS_PREFIX = "%";

const MAX_MATCHES = 200;

export function TextCommands({
  search,
  onDone,
}: {
  search: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setFoundText = useSetAtom(foundTextAtom);
  // Not suspense: the field of the palette stays while the notes load. All of them, and not a request for each search: an
  // autosave keeps this list up to date.
  const { data: notes = [], error } = useQuery(notesQueryOptions());
  const { foundNotes, hasMore } = findInNotes({
    notes,
    search,
    limit: MAX_MATCHES,
  });

  return (
    <>
      <QueryError error={error} className="my-1" />
      {foundNotes.map(({ note, matches, count }) => (
        <CommandGroup
          key={note.id}
          heading={
            <div className="flex items-center gap-2 [&>svg]:size-4 [&>svg]:shrink-0">
              <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
              <div className="grid min-w-0 grow">
                <FolderPath folderId={note.folderId} />
                <span className="truncate text-sm text-foreground">
                  {note.title}
                </span>
              </div>
              <span className="tabular-nums">{count}</span>
            </div>
          }
        >
          {matches.map(({ line, column, text, before, after }) => (
            <CommandItem
              key={`${line}:${column}`}
              value={`${note.id}:${line}:${column}`}
              // Without the space for a check mark, which a match never has.
              className="py-1.5! text-sm! *:[svg]:hidden"
              onSelect={() => {
                onDone();
                setFoundText({
                  noteId: note.id,
                  line,
                  column,
                  length: text.length,
                });
                void navigate({
                  to: "/note/$noteId",
                  params: { noteId: note.id },
                });
              }}
            >
              <span className="min-w-6 shrink-0 text-end text-xs text-muted-foreground tabular-nums">
                <span className="sr-only">{t("commandTextLine")} </span>
                {line}
              </span>
              <span className="truncate">
                {before}
                <HighlightedText text={text} search={search} />
                {after}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      ))}
      {hasMore && (
        <p className="px-3 py-2 text-center text-xs text-muted-foreground">
          {t("commandTextLimit", { count: MAX_MATCHES })}
        </p>
      )}
    </>
  );
}
