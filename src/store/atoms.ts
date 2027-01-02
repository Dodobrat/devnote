import { atom, createStore } from "jotai";

import { PINNED_FOLDER_ID } from "~/constants/folders";
import { SIDEBAR_MIN_WIDTH } from "~/constants/sidebar";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveSchema,
  containedWidthSchema,
  contentsSchema,
  hiddenContentsNotesSchema,
  installButtonSchema,
  lastOpenedNoteSchema,
  numberedNotesSchema,
  openFoldersSchema,
  paletteSchema,
  passkeyIdSchema,
  sidebarOpenSchema,
  sidebarSideSchema,
  sidebarWidthSchema,
  styleSchema,
  themeSchema,
  timestampSchema,
} from "~/schemas/preferences";

import { atomWithValidatedStorage } from "./utils";

export const jotaiStore = createStore();

// Keys of the persisted atoms in `localStorage`. Users have their settings under them, so they never change.
const storeKeys = {
  theme: "devnote.theme",
  style: "devnote.style",
  palette: "devnote.palette",
  sidebarOpen: "devnote.sidebar",
  sidebarWidth: "devnote.sidebar.width",
  sidebarSide: "devnote.sidebar.side",
  installButton: "devnote.sidebar.installButton",
  openFolders: "devnote.sidebar.openFolders",
  autosave: "devnote.editor.autosave",
  lastOpenedNote: "devnote.editor.lastOpenedNote",
  containedWidth: "devnote.editor.containedWidth",
  contents: "devnote.editor.contents",
  numberedNotes: "devnote.editor.numberedNotes",
  hiddenContentsNotes: "devnote.editor.hiddenContentsNotes",
  passkeyId: "devnote.notes.passkeyId",
  lastBackupAt: "devnote.notes.lastBackupAt",
  backupRemindedAt: "devnote.notes.backupRemindedAt",
} as const;

// Persisted atoms

export const themeAtom = atomWithValidatedStorage(
  storeKeys.theme,
  themeSchema,
  "system",
);

export const styleAtom = atomWithValidatedStorage(
  storeKeys.style,
  styleSchema,
  "default",
);

export const paletteAtom = atomWithValidatedStorage(
  storeKeys.palette,
  paletteSchema,
  "neutral",
);

const storedSidebarOpenAtom = atomWithValidatedStorage(
  storeKeys.sidebarOpen,
  sidebarOpenSchema,
  true,
);

// Only the text of the note is on the screen. Not persisted: the app never opens without its sidebar and bar.
export const zenModeAtom = atom(false);

// Closed in zen mode, which leaves what is stored as it is. Whatever opens the sidebar ends zen mode.
export const sidebarOpenAtom = atom(
  (get) => get(storedSidebarOpenAtom) && !get(zenModeAtom),
  (_get, set, isOpen: boolean) => {
    if (isOpen) set(zenModeAtom, false);
    set(storedSidebarOpenAtom, isOpen);
  },
);

// In rem.
export const sidebarWidthAtom = atomWithValidatedStorage(
  storeKeys.sidebarWidth,
  sidebarWidthSchema,
  SIDEBAR_MIN_WIDTH,
);

export const sidebarSideAtom = atomWithValidatedStorage(
  storeKeys.sidebarSide,
  sidebarSideSchema,
  "left",
);

// Whether the sidebar may offer to install the app.
export const installButtonAtom = atomWithValidatedStorage(
  storeKeys.installButton,
  installButtonSchema,
  true,
);

// The ids of the folders whose content the sidebar shows.
export const openFoldersAtom = atomWithValidatedStorage(
  storeKeys.openFolders,
  openFoldersSchema,
  [PINNED_FOLDER_ID],
);

export const autosaveAtom = atomWithValidatedStorage(
  storeKeys.autosave,
  autosaveSchema,
  true,
);

export const containedWidthAtom = atomWithValidatedStorage(
  storeKeys.containedWidth,
  containedWidthSchema,
  true,
);

// Whether the headings of a note are beside it, where there is room.
export const contentsAtom = atomWithValidatedStorage(
  storeKeys.contents,
  contentsSchema,
  true,
);

// The id of the note the app opens on; empty when there is none.
export const lastOpenedNoteAtom = atomWithValidatedStorage(
  storeKeys.lastOpenedNote,
  lastOpenedNoteSchema,
  "",
);

// The ids of the notes that show line numbers.
export const numberedNotesAtom = atomWithValidatedStorage(
  storeKeys.numberedNotes,
  numberedNotesSchema,
  [],
);

// The ids of the notes whose headings are not beside them, although `contentsAtom` is on.
export const hiddenContentsNotesAtom = atomWithValidatedStorage(
  storeKeys.hiddenContentsNotes,
  hiddenContentsNotesSchema,
  [],
);

// The passkey that opens locked notes. Empty until the first note is locked.
export const passkeyIdAtom = atomWithValidatedStorage(
  storeKeys.passkeyId,
  passkeyIdSchema,
  "",
);

// 0 when there was none yet, as the next one.
export const lastBackupAtAtom = atomWithValidatedStorage(
  storeKeys.lastBackupAt,
  timestampSchema,
  0,
);

export const backupRemindedAtAtom = atomWithValidatedStorage(
  storeKeys.backupRemindedAt,
  timestampSchema,
  0,
);

// Setters

const setListed = ({
  ids,
  id,
  isListed,
}: {
  ids: readonly string[];
  id: string;
  isListed: boolean;
}) => {
  const otherIds = ids.filter((other) => other !== id);
  return isListed ? [...otherIds, id] : otherIds;
};

export const setNoteNumberedAtom = atom(
  null,
  (get, set, { id, isNumbered }: { id: Note["id"]; isNumbered: boolean }) =>
    set(
      numberedNotesAtom,
      setListed({ ids: get(numberedNotesAtom), id, isListed: isNumbered }),
    ),
);

export const setContentsHiddenAtom = atom(
  null,
  (get, set, { id, isHidden }: { id: Note["id"]; isHidden: boolean }) =>
    set(
      hiddenContentsNotesAtom,
      setListed({ ids: get(hiddenContentsNotesAtom), id, isListed: isHidden }),
    ),
);

export const setFolderOpenAtom = atom(
  null,
  (get, set, { id, isOpen }: { id: string; isOpen: boolean }) =>
    set(
      openFoldersAtom,
      setListed({ ids: get(openFoldersAtom), id, isListed: isOpen }),
    ),
);

// Session atoms

export const commandPaletteOpenAtom = atom(false);

// The match picked in the command palette, until the page of its note has selected it.
export const foundTextAtom = atom<{
  noteId: Note["id"];
  line: number;
  column: number;
  length: number;
} | null>(null);

// What the command palette asks of the sections of the open note, until its editor has done it.
export const sectionsRequestAtom = atom<"collapse" | "expand" | null>(null);

// What the sidebar searches for; it shows the tree when empty.
export const notesSearchAtom = atom("");

// The sidebar's notes are picked for a bulk action instead of opened; `null` when they are not.
export type NotesSelection = {
  action: "delete" | "export";
  ids: ReadonlySet<Note["id"]>;
};
export const notesSelectionAtom = atom<NotesSelection | null>(null);

// The browser's own install prompt, kept until the user asks for it.
export const installPromptAtom = atom<BeforeInstallPromptEvent | null>(null);

export const showInstallPromptAtom = atom(null, (get, set) => {
  void get(installPromptAtom)?.prompt();
  // A prompt can be shown only once, whatever the user answers.
  set(installPromptAtom, null);
});
