import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useAtom } from "jotai";
import {
  FolderIcon,
  MilestoneIcon,
  StickyNoteIcon,
  StickyNotePlusIcon,
  TerminalIcon,
} from "lucide-react";

import { HighlightedText } from "~/components/highlighted-text";
import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { type NoteDialog, NoteDialogs } from "~/components/notes/note-dialogs";
import { ShortcutKey } from "~/components/shortcut-key";
import { ShortcutsDialog } from "~/components/shortcuts-dialog";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "~/components/ui/command";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import {
  isActionPaletteKey,
  isCommandPaletteKey,
  SHORTCUT_LABELS,
} from "~/lib/keyboard";
import { matchesSearch } from "~/lib/notes/note-search";
import { foldersQueryOptions } from "~/queries/notes/folders";
import {
  noteQueryOptions,
  noteSearchQueryOptions,
} from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import { commandPaletteOpenAtom } from "~/store/atoms";

import { ActionCommands, ACTIONS_PREFIX } from "./action-commands";
import { APP_PAGES } from "./app-pages";
import { NewFolderDialog } from "./folder-name-dialog";
import { ImportNotesDialog } from "./import-notes-dialog";
import { useShowFolder } from "./use-show-folder";

// What the prompt starts with decides what it looks for: pages, actions, or notes when it is neither.
const PAGES_PREFIX = "/";

export function CommandPalette() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useAtom(commandPaletteOpenAtom);
  const [prompt, setPrompt] = useState("");
  // What an action opened: the palette is closed by then.
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  // With the note it is for, so it never shows for another one that opens meanwhile.
  const [noteDialog, setNoteDialog] = useState<{
    noteId: Note["id"];
    dialog: NoteDialog;
  } | null>(null);

  const { noteId = "" } = useParams({ strict: false });
  // Not suspense: the palette works without a note.
  const { data: note = null } = useQuery({
    ...noteQueryOptions(noteId),
    enabled: Boolean(noteId),
  });

  useDocumentKeyDown((event) => {
    const isActionPalette = isActionPaletteKey(event);
    if (!isActionPalette && !isCommandPaletteKey(event)) return;
    event.preventDefault();
    setPrompt(isActionPalette ? ACTIONS_PREFIX : "");
    setIsOpen(true);
  });

  const isPages = prompt.startsWith(PAGES_PREFIX);
  const isActions = prompt.startsWith(ACTIONS_PREFIX);
  const isNotes = Boolean(prompt) && !isPages && !isActions;
  const close = () => setIsOpen(false);

  return (
    <>
      <CommandDialog
        title={t("commandTitle")}
        description={t("commandDescription")}
        open={isOpen}
        onOpenChange={setIsOpen}
        onOpenChangeComplete={(open) => {
          if (!open) setPrompt("");
        }}
        className="max-w-2xl"
      >
        {/* The notes and folders come filtered. */}
        <Command
          shouldFilter={!isNotes}
          className="**:data-[slot=command-input]:text-base **:data-[slot=command-item]:gap-3 **:data-[slot=command-item]:px-3 **:data-[slot=command-item]:py-2.5 **:data-[slot=command-item]:text-base **:data-[slot=input-group]:h-12!"
        >
          <CommandInput
            value={prompt}
            onValueChange={setPrompt}
            placeholder={t("commandPlaceholder")}
          />
          <CommandList className="max-h-[min(28rem,50svh)]">
            <CommandEmpty>{t("commandEmpty")}</CommandEmpty>
            {!prompt && <Suggestions onPick={setPrompt} />}
            {isPages && <PageCommands prompt={prompt} onDone={close} />}
            {isActions && (
              <ActionCommands
                note={note}
                onDone={close}
                onOpenNoteDialog={(dialog) =>
                  note && setNoteDialog({ noteId: note.id, dialog })
                }
                onNewFolder={() => setIsNewFolderOpen(true)}
                onImport={() => setIsImportOpen(true)}
                onShowShortcuts={() => setIsShortcutsOpen(true)}
              />
            )}
            {isNotes && <FoundCommands prompt={prompt} onDone={close} />}
          </CommandList>
        </Command>
      </CommandDialog>
      <NewFolderDialog
        parentId={ROOT_FOLDER_ID}
        open={isNewFolderOpen}
        onClose={() => setIsNewFolderOpen(false)}
      />
      <ImportNotesDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
      <ShortcutsDialog
        open={isShortcutsOpen}
        onOpenChange={setIsShortcutsOpen}
      />
      {note && (
        <NoteDialogs
          key={note.id}
          note={note}
          openDialog={noteDialog?.noteId === note.id ? noteDialog.dialog : null}
          onClose={() => setNoteDialog(null)}
        />
      )}
    </>
  );
}

function Suggestions({ onPick }: { onPick: (prompt: string) => void }) {
  const { t } = useTranslation();

  return (
    <CommandGroup heading={t("commandSuggestions")}>
      <CommandItem onSelect={() => onPick(PAGES_PREFIX)}>
        <MilestoneIcon />
        <span>
          <Trans
            i18nKey="commandSuggestPages"
            components={{ key: <ShortcutKey className="ml-0" /> }}
          />
        </span>
      </CommandItem>
      <CommandItem onSelect={() => onPick(ACTIONS_PREFIX)}>
        <TerminalIcon />
        <span>
          <Trans
            i18nKey="commandSuggestActions"
            components={{ key: <ShortcutKey className="ml-0" /> }}
          />
        </span>
      </CommandItem>
      <CommandItem disabled>
        <StickyNoteIcon />
        {t("commandSuggestNotes")}
      </CommandItem>
    </CommandGroup>
  );
}

type CommandsProps = { onDone: () => void };

function PageCommands({ prompt, onDone }: CommandsProps & { prompt: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const goTo = (to: string) => {
    onDone();
    void navigate({ to });
  };

  return (
    <>
      <CommandGroup heading={t("commandPages")}>
        <CommandItem
          keywords={["/note/new"]}
          onSelect={() => goTo("/note/new")}
        >
          <StickyNotePlusIcon />
          {t("navNewNote")}
          <CommandShortcut>{SHORTCUT_LABELS.newNote}</CommandShortcut>
        </CommandItem>
        {APP_PAGES.map(({ to, label, Icon }) => (
          <CommandItem key={to} keywords={[to]} onSelect={() => goTo(to)}>
            <Icon />
            {t(label)}
          </CommandItem>
        ))}
      </CommandGroup>
      {prompt !== PAGES_PREFIX && (
        <CommandGroup forceMount>
          <CommandItem forceMount onSelect={() => goTo(prompt)}>
            <MilestoneIcon />
            {t("commandGoTo", { path: prompt })}
          </CommandItem>
        </CommandGroup>
      )}
    </>
  );
}

function FoundCommands({ prompt, onDone }: CommandsProps & { prompt: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Not suspense: the notes found so far stay while the next letter is searched for.
  const { data: notes } = useQuery({
    ...noteSearchQueryOptions(prompt),
    placeholderData: keepPreviousData,
  });

  const { data: folders = [] } = useQuery(foldersQueryOptions());
  const showFolder = useShowFolder();
  const foundFolders = folders.filter(({ name }) =>
    matchesSearch({ name, search: prompt }),
  );

  // Together with the notes: the first item to show gets selected, and that is the first note.
  if (!notes) return null;
  return (
    <>
      {notes.length > 0 && (
        <CommandGroup heading={t("commandNotes")}>
          {notes.map((note) => (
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
