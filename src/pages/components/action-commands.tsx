import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  AppWindowMacIcon,
  DownloadIcon,
  FolderPlusIcon,
  FoldHorizontalIcon,
  FoldVerticalIcon,
  KeyboardIcon,
  LaptopMinimalIcon,
  type LucideIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SaveIcon,
  SearchIcon,
  StickyNotePlusIcon,
  SunIcon,
  Trash2Icon,
  UnfoldVerticalIcon,
  UploadIcon,
} from "lucide-react";

import type { NoteDialog } from "~/components/notes/note-dialogs";
import {
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "~/components/ui/command";
import { useSidebar } from "~/components/ui/sidebar";
import { PINNED_FOLDER_ID } from "~/constants/folders";
import { SAVE_NOTE_BUTTON_ID } from "~/constants/note-editor";
import { useNoteActions } from "~/hooks/use-note-actions";
import { useTheme } from "~/hooks/use-theme";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { foldersQueryOptions } from "~/queries/notes/folders";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveAtom,
  containedWidthAtom,
  installButtonAtom,
  installPromptAtom,
  notesSearchAtom,
  type NotesSelection,
  notesSelectionAtom,
  openFoldersAtom,
  showInstallPromptAtom,
  sidebarSideAtom,
} from "~/store/atoms";

import { useFocusNotesSearch } from "./use-focus-notes-search";
import { useOpenSidebar } from "./use-open-sidebar";

export const ACTIONS_PREFIX = ">";

type Action = {
  label: string;
  Icon: LucideIcon;
  run: () => void;
  // Set for what is on or off.
  isChecked?: boolean;
  isDisabled?: boolean;
  shortcut?: string;
};

type ActionCommandsProps = {
  // The one that is open, if any.
  note: Note | null;
  onDone: () => void;
  onOpenNoteDialog: (dialog: NoteDialog) => void;
  onNewFolder: () => void;
  onImport: () => void;
  onShowShortcuts: () => void;
};

export function ActionCommands({
  note,
  onDone,
  onOpenNoteDialog,
  onNewFolder,
  onImport,
  onShowShortcuts,
}: ActionCommandsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const { toggleSidebar } = useSidebar();
  const openSidebar = useOpenSidebar();
  const focusNotesSearch = useFocusNotesSearch();
  const { theme, setTheme } = useTheme();
  // Not suspense: the other actions do not need the folders.
  const { data: folders = [] } = useQuery(foldersQueryOptions());
  const [isAutosaveOn, setIsAutosaveOn] = useAtom(autosaveAtom);
  const [isContainedWidth, setIsContainedWidth] = useAtom(containedWidthAtom);
  const [isInstallButtonOn, setIsInstallButtonOn] = useAtom(installButtonAtom);
  const [sidebarSide, setSidebarSide] = useAtom(sidebarSideAtom);
  const [selection, setSelection] = useAtom(notesSelectionAtom);
  const installPrompt = useAtomValue(installPromptAtom);
  const showInstallPrompt = useSetAtom(showInstallPromptAtom);
  const setOpenFolders = useSetAtom(openFoldersAtom);
  const setNotesSearch = useSetAtom(notesSearchAtom);

  const startSelection = (action: NotesSelection["action"]) => {
    setSelection({ action, ids: new Set() });
    openSidebar();
  };
  const showTree = (openFolders: string[]) => {
    setNotesSearch("");
    setOpenFolders(openFolders);
    openSidebar();
  };

  const saveAction: Action = {
    label: t("editorSave"),
    Icon: SaveIcon,
    run: () => document.getElementById(SAVE_NOTE_BUTTON_ID)?.click(),
    shortcut: SHORTCUT_LABELS.saveNote,
  };

  return (
    <>
      {note && (
        <NoteActionGroup
          note={note}
          saveAction={saveAction}
          onDone={onDone}
          onOpenDialog={onOpenNoteDialog}
        />
      )}
      {matchRoute({ to: "/note/new" }) && (
        <ActionGroup
          heading={t("commandThisNote")}
          actions={[saveAction]}
          onDone={onDone}
        />
      )}
      <ActionGroup
        heading={t("commandNotes")}
        onDone={onDone}
        actions={[
          {
            label: t("navNewNote"),
            Icon: StickyNotePlusIcon,
            run: () => void navigate({ to: "/note/new" }),
            shortcut: SHORTCUT_LABELS.newNote,
          },
          { label: t("foldersNew"), Icon: FolderPlusIcon, run: onNewFolder },
          {
            label: t("notesSearch"),
            Icon: SearchIcon,
            run: focusNotesSearch,
            shortcut: SHORTCUT_LABELS.searchNotes,
          },
          {
            label: t("foldersExpandAll"),
            Icon: UnfoldVerticalIcon,
            run: () =>
              showTree([PINNED_FOLDER_ID, ...folders.map(({ id }) => id)]),
          },
          {
            label: t("foldersCollapseAll"),
            Icon: FoldVerticalIcon,
            run: () => showTree([]),
          },
          { label: t("notesImportTitle"), Icon: DownloadIcon, run: onImport },
          {
            label: t("notesExportTitle"),
            Icon: UploadIcon,
            run: () => startSelection("export"),
            isDisabled: selection !== null,
          },
          {
            label: t("notesBulkDelete"),
            Icon: Trash2Icon,
            run: () => startSelection("delete"),
            isDisabled: selection !== null,
          },
        ]}
      />
      <ActionGroup
        heading={t("settingsAppearance")}
        onDone={onDone}
        actions={[
          {
            label: t("commandThemeLight"),
            Icon: SunIcon,
            run: () => setTheme("light"),
            isChecked: theme === "light",
          },
          {
            label: t("commandThemeDark"),
            Icon: MoonIcon,
            run: () => setTheme("dark"),
            isChecked: theme === "dark",
          },
          {
            label: t("commandThemeSystem"),
            Icon: LaptopMinimalIcon,
            run: () => setTheme("system"),
            isChecked: theme === "system",
          },
          {
            label: t("sidebarToggle"),
            Icon: PanelLeftIcon,
            run: toggleSidebar,
            shortcut: SHORTCUT_LABELS.toggleSidebar,
          },
          {
            label: t("commandSidebarLeft"),
            Icon: PanelLeftIcon,
            run: () => setSidebarSide("left"),
            isChecked: sidebarSide === "left",
          },
          {
            label: t("commandSidebarRight"),
            Icon: PanelRightIcon,
            run: () => setSidebarSide("right"),
            isChecked: sidebarSide === "right",
          },
          {
            label: t("commandToggleContainedWidth"),
            Icon: FoldHorizontalIcon,
            run: () => setIsContainedWidth(!isContainedWidth),
            isChecked: isContainedWidth,
          },
        ]}
      />
      <ActionGroup
        heading={t("commandApp")}
        onDone={onDone}
        actions={[
          {
            label: t("shortcutsTitle"),
            Icon: KeyboardIcon,
            run: onShowShortcuts,
          },
          {
            label: t("commandToggleAutosave"),
            Icon: SaveIcon,
            run: () => setIsAutosaveOn(!isAutosaveOn),
            isChecked: isAutosaveOn,
          },
          {
            label: t("commandToggleInstallButton"),
            Icon: AppWindowMacIcon,
            run: () => setIsInstallButtonOn(!isInstallButtonOn),
            isChecked: isInstallButtonOn,
          },
          ...(installPrompt
            ? [
                {
                  label: t("pwaInstall"),
                  Icon: AppWindowMacIcon,
                  run: showInstallPrompt,
                },
              ]
            : []),
        ]}
      />
    </>
  );
}

function NoteActionGroup({
  note,
  saveAction,
  onDone,
  onOpenDialog,
}: {
  note: Note;
  saveAction: Action;
  onDone: () => void;
  onOpenDialog: (dialog: NoteDialog) => void;
}) {
  const { t } = useTranslation();
  const actionGroups = useNoteActions({ note, onOpenDialog });

  return (
    <ActionGroup
      heading={t("commandThisNote")}
      actions={[saveAction, ...actionGroups.flat()]}
      onDone={onDone}
    />
  );
}

function ActionGroup({
  heading,
  actions,
  onDone,
}: {
  heading: string;
  actions: readonly Action[];
  onDone: () => void;
}) {
  return (
    <CommandGroup heading={heading}>
      {actions.map(
        ({ label, Icon, run, isChecked, isDisabled = false, shortcut }) => (
          <CommandItem
            key={label}
            value={label}
            // The whole prompt has to be found in one text, in order: the prefix, then what comes after it.
            keywords={[`${ACTIONS_PREFIX} ${label}`]}
            disabled={isDisabled}
            data-checked={isChecked}
            onSelect={() => {
              onDone();
              run();
            }}
          >
            <Icon />
            {label}
            {shortcut && <CommandShortcut>{shortcut}</CommandShortcut>}
          </CommandItem>
        ),
      )}
    </CommandGroup>
  );
}
