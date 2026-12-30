import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useMatchRoute, useNavigate } from "@tanstack/react-router";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  AppWindowIcon,
  AppWindowMacIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  BookOpenIcon,
  CloudIcon,
  DownloadIcon,
  FolderPlusIcon,
  FoldHorizontalIcon,
  FoldVerticalIcon,
  KeyboardIcon,
  LaptopMinimalIcon,
  LayoutTemplateIcon,
  ListChevronsDownUpIcon,
  ListChevronsUpDownIcon,
  MoonIcon,
  PaletteIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SaveIcon,
  SearchIcon,
  StickyNotePlusIcon,
  SunIcon,
  TableOfContentsIcon,
  TerminalIcon,
  TextSearchIcon,
  Trash2Icon,
  UnfoldVerticalIcon,
  UploadIcon,
} from "lucide-react";

import { BUILT_IN_FOLDERS } from "~/components/notes/built-in-folders";
import type { NoteDialog } from "~/components/notes/note-dialogs";
import { useSidebar } from "~/components/ui/sidebar";
import { EDITOR_KEYS } from "~/constants/keyboard";
import { SAVE_NOTE_BUTTON_ID } from "~/constants/note-editor";
import { PALETTES } from "~/constants/palettes";
import { useBackup } from "~/hooks/notes/use-backup";
import { useNoteActions } from "~/hooks/notes/use-note-actions";
import { useTemplates } from "~/hooks/notes/use-templates";
import { useTheme } from "~/hooks/use-theme";
import { getShortcutLabel, SHORTCUT_LABELS } from "~/lib/keyboard";
import { foldersQueryOptions } from "~/queries/notes/folders";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveAtom,
  containedWidthAtom,
  contentsAtom,
  installButtonAtom,
  installPromptAtom,
  notesSearchAtom,
  type NotesSelection,
  notesSelectionAtom,
  openFoldersAtom,
  paletteAtom,
  sectionsRequestAtom,
  showInstallPromptAtom,
  sidebarSideAtom,
  styleAtom,
} from "~/store/atoms";

import { useFocusNotesSearch } from "../sidebar/use-focus-notes-search";
import { useOpenSidebar } from "../sidebar/use-open-sidebar";
import { type Action, ActionGroup } from "./action-group";

type ActionCommandsProps = {
  // The one that is open, if any.
  note: Note | null;
  onDone: () => void;
  onOpenNoteDialog: (dialog: NoteDialog) => void;
  onFindInNotes: () => void;
  onNewFolder: () => void;
  onImport: () => void;
  onRestoreBackup: () => void;
  onShowShortcuts: () => void;
};

export function ActionCommands({
  note,
  onDone,
  onOpenNoteDialog,
  onFindInNotes,
  onNewFolder,
  onImport,
  onRestoreBackup,
  onShowShortcuts,
}: ActionCommandsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const { toggleSidebar } = useSidebar();
  const openSidebar = useOpenSidebar();
  const focusNotesSearch = useFocusNotesSearch();
  const { theme, setTheme } = useTheme();
  const [style, setStyle] = useAtom(styleAtom);
  const [palette, setPalette] = useAtom(paletteAtom);
  const { mutate: backUp } = useBackup();
  const { builtInTemplates, ownTemplates } = useTemplates();
  // Not suspense: the other actions do not need the folders.
  const { data: folders = [] } = useQuery(foldersQueryOptions());
  const [isAutosaveOn, setIsAutosaveOn] = useAtom(autosaveAtom);
  const [isContainedWidth, setIsContainedWidth] = useAtom(containedWidthAtom);
  const [hasContents, setHasContents] = useAtom(contentsAtom);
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

  const setSectionsRequest = useSetAtom(sectionsRequestAtom);
  const sectionActions: Action[] = [
    {
      label: t("commandCollapseSections"),
      Icon: ListChevronsDownUpIcon,
      run: () => setSectionsRequest("collapse"),
      shortcut: getShortcutLabel(EDITOR_KEYS.collapseAllSections),
    },
    {
      label: t("commandExpandSections"),
      Icon: ListChevronsUpDownIcon,
      run: () => setSectionsRequest("expand"),
      shortcut: getShortcutLabel(EDITOR_KEYS.expandAllSections),
    },
  ];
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
          editorActions={[saveAction, ...sectionActions]}
          onDone={onDone}
          onOpenDialog={onOpenNoteDialog}
        />
      )}
      {matchRoute({ to: "/note/new" }) && (
        <ActionGroup
          heading={t("commandThisNote")}
          actions={[saveAction, ...sectionActions]}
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
            label: t("commandFindInNotes"),
            Icon: TextSearchIcon,
            run: onFindInNotes,
            shortcut: SHORTCUT_LABELS.findInNotes,
          },
          {
            label: t("foldersExpandAll"),
            Icon: UnfoldVerticalIcon,
            run: () =>
              showTree([...BUILT_IN_FOLDERS, ...folders].map(({ id }) => id)),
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
            label: t("backupCreate"),
            Icon: ArchiveIcon,
            run: () => backUp(),
          },
          {
            label: t("backupRestoreTitle"),
            Icon: ArchiveRestoreIcon,
            run: onRestoreBackup,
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
        heading={t("templatesTitle")}
        onDone={onDone}
        actions={[...ownTemplates, ...builtInTemplates].map(({ id, name }) => ({
          id,
          label: t("templateUse", { name }),
          Icon: LayoutTemplateIcon,
          run: () =>
            void navigate({ to: "/note/new", search: { templateId: id } }),
        }))}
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
            label: t("commandStyleDefault"),
            Icon: AppWindowIcon,
            run: () => setStyle("default"),
            isChecked: style === "default",
          },
          {
            label: t("commandStyleTerminal"),
            Icon: TerminalIcon,
            run: () => setStyle("terminal"),
            isChecked: style === "terminal",
          },
          {
            label: t("commandStylePaper"),
            Icon: BookOpenIcon,
            run: () => setStyle("paper"),
            isChecked: style === "paper",
          },
          {
            label: t("commandStyleSoft"),
            Icon: CloudIcon,
            run: () => setStyle("soft"),
            isChecked: style === "soft",
          },
          ...PALETTES.map(({ value, label }) => ({
            label: t("commandPalette", { name: t(label) }),
            Icon: PaletteIcon,
            run: () => setPalette(value),
            isChecked: palette === value,
          })),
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
          {
            label: t("commandToggleContents"),
            Icon: TableOfContentsIcon,
            run: () => setHasContents(!hasContents),
            isChecked: hasContents,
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
          ...(installPrompt
            ? [
                {
                  label: t("commandToggleInstallButton"),
                  Icon: AppWindowMacIcon,
                  run: () => setIsInstallButtonOn(!isInstallButtonOn),
                  isChecked: isInstallButtonOn,
                },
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
  editorActions,
  onDone,
  onOpenDialog,
}: {
  note: Note;
  editorActions: Action[];
  onDone: () => void;
  onOpenDialog: (dialog: NoteDialog) => void;
}) {
  const { t } = useTranslation();
  const actionGroups = useNoteActions({ note, onOpenDialog });

  return (
    <ActionGroup
      heading={t("commandThisNote")}
      actions={[...editorActions, ...actionGroups.flat()]}
      onDone={onDone}
    />
  );
}
