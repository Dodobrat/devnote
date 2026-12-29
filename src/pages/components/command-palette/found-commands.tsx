import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { FolderIcon, StickyNoteIcon } from "lucide-react";

import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { CommandGroup, CommandItem } from "~/components/ui/command";
import { matchesSearch } from "~/lib/notes/note-search";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

import { HighlightedText } from "../highlighted-text";
import { useShowFolder } from "../notes-tree/use-show-folder";

export function FoundCommands({
  prompt,
  onDone,
}: {
  prompt: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Not suspense: the field of the palette stays while the notes load.
  const { data: notes } = useQuery(notesQueryOptions());
  const { data: folders = [] } = useQuery(foldersQueryOptions());
  const showFolder = useShowFolder();
  const foundFolders = folders.filter(({ name }) =>
    matchesSearch({ name, search: prompt }),
  );

  // Together with the notes: the first item to show gets selected, and that is the first note.
  if (!notes) return null;
  const foundNotes = notes.filter(({ title }) =>
    matchesSearch({ name: title, search: prompt }),
  );
  return (
    <>
      {foundNotes.length > 0 && (
        <CommandGroup heading={t("commandNotes")}>
          {foundNotes.map((note) => (
            <CommandItem
              key={note.id}
              value={note.id}
              onSelect={() => {
                onDone();
                void navigate({
                  to: "/note/$noteId",
                  params: { noteId: note.id },
                });
              }}
            >
              <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
              <div className="grid min-w-0">
                <FolderPath folderId={note.folderId} />
                <span className="truncate font-medium">
                  <HighlightedText text={note.title} search={prompt} />
                </span>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {foundFolders.length > 0 && (
        <CommandGroup heading={t("commandFolders")}>
          {foundFolders.map((folder) => (
            <CommandItem
              key={folder.id}
              value={folder.id}
              onSelect={() => {
                onDone();
                showFolder({ folder, folders });
              }}
            >
              <ItemIcon item={folder} DefaultIcon={FolderIcon} />
              <span className="font-medium">
                <HighlightedText text={folder.name} search={prompt} />
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  );
}
