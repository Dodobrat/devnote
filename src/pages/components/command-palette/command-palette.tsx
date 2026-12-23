import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useAtom } from "jotai";
import {
  MilestoneIcon,
  StickyNoteIcon,
  TerminalIcon,
  TextSearchIcon,
} from "lucide-react";

import { type NoteDialog, NoteDialogs } from "~/components/notes/note-dialogs";
import { ShortcutKey } from "~/components/shortcuts/shortcut-key";
import { ShortcutsDialog } from "~/components/shortcuts/shortcuts-dialog";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import {
  isActionPaletteKey,
  isCommandPaletteKey,
  isFindInNotesKey,
} from "~/lib/keyboard";
import { noteQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import { commandPaletteOpenAtom } from "~/store/atoms";

import { NewFolderDialog } from "../folder-name-dialog";
import { ImportNotesDialog } from "../import-notes-dialog";
import { ActionCommands } from "./action-commands";
import { ACTIONS_PREFIX } from "./action-group";
import { FoundCommands } from "./found-commands";
import { PageCommands, PAGES_PREFIX } from "./page-commands";
import { TextCommands, TEXTS_PREFIX } from "./text-commands";

const getShortcutPrompt = (event: KeyboardEvent) => {
  if (isCommandPaletteKey(event)) return "";
  if (isActionPaletteKey(event)) return ACTIONS_PREFIX;
  if (isFindInNotesKey(event)) return TEXTS_PREFIX;
  return null;
};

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

  const openWith = (newPrompt: string) => {
    setPrompt(newPrompt);
    setIsOpen(true);
  };

  useDocumentKeyDown((event) => {
    const shortcutPrompt = getShortcutPrompt(event);
    if (shortcutPrompt === null) return;
    event.preventDefault();
    openWith(shortcutPrompt);
  });

  // What the prompt starts with decides what it looks for: pages, actions, text in the notes, or notes when it is none of them.
  const isPages = prompt.startsWith(PAGES_PREFIX);
  const isActions = prompt.startsWith(ACTIONS_PREFIX);
  const isTexts = prompt.startsWith(TEXTS_PREFIX);
  const isNotes = Boolean(prompt) && !isPages && !isActions && !isTexts;
  const textSearch = isTexts
    ? prompt.slice(TEXTS_PREFIX.length).trimStart()
    : "";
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
        {/* The notes, the folders and the text in the notes come filtered. */}
        <Command
          shouldFilter={!isNotes && !isTexts}
          className="**:data-[slot=command-input]:text-base **:data-[slot=command-item]:gap-3 **:data-[slot=command-item]:px-3 **:data-[slot=command-item]:py-2.5 **:data-[slot=command-item]:text-base **:data-[slot=input-group]:h-12!"
        >
          <CommandInput
            value={prompt}
            onValueChange={setPrompt}
            placeholder={t("commandPlaceholder")}
          />
          <CommandList className="max-h-[min(28rem,50svh)]">
            <CommandEmpty className="[&:has(~[role=alert])]:hidden">
              {isTexts && !textSearch
                ? t("commandTextHint")
                : t("commandEmpty")}
            </CommandEmpty>
            {!prompt && <Suggestions onPick={setPrompt} />}
            {isPages && <PageCommands prompt={prompt} onDone={close} />}
            {isActions && (
              <ActionCommands
                note={note}
                onDone={close}
                onOpenNoteDialog={(dialog) =>
                  note && setNoteDialog({ noteId: note.id, dialog })
                }
                onFindInNotes={() => openWith(TEXTS_PREFIX)}
                onNewFolder={() => setIsNewFolderOpen(true)}
                onImport={() => setIsImportOpen(true)}
                onShowShortcuts={() => setIsShortcutsOpen(true)}
              />
            )}
            {isTexts && <TextCommands search={textSearch} onDone={close} />}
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
      <CommandItem onSelect={() => onPick(TEXTS_PREFIX)}>
        <TextSearchIcon />
        <span>
          <Trans
            i18nKey="commandSuggestTexts"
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
