import { atom, createStore } from "jotai";

import { PINNED_FOLDER_ID } from "~/constants/folders";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveSchema,
  containedWidthSchema,
  installButtonSchema,
  lastOpenedNoteSchema,
  openFoldersSchema,
  sidebarOpenSchema,
  themeSchema,
} from "~/schemas/preferences";

import { atomWithValidatedStorage } from "./utils";

export const jotaiStore = createStore();

// Keys of the persisted atoms in `localStorage`. Users have their settings under them, so they never change.
const storeKeys = {
  theme: "devnote.theme",
  sidebarOpen: "devnote.sidebar",
  installButton: "devnote.sidebar.installButton",
  openFolders: "devnote.sidebar.openFolders",
  autosave: "devnote.editor.autosave",
  lastOpenedNote: "devnote.editor.lastOpenedNote",
  containedWidth: "devnote.editor.containedWidth",
} as const;

// Persisted atoms

export const themeAtom = atomWithValidatedStorage(
  storeKeys.theme,
  themeSchema,
  "system",
);

export const sidebarOpenAtom = atomWithValidatedStorage(
  storeKeys.sidebarOpen,
  sidebarOpenSchema,
  true,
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

// The id of the note the app opens on; empty when there is none.
export const lastOpenedNoteAtom = atomWithValidatedStorage(
  storeKeys.lastOpenedNote,
  lastOpenedNoteSchema,
  "",
);

// Setters

export const setFolderOpenAtom = atom(
  null,
  (get, set, { id, isOpen }: { id: string; isOpen: boolean }) => {
    const otherIds = get(openFoldersAtom).filter((other) => other !== id);
    set(openFoldersAtom, isOpen ? [...otherIds, id] : otherIds);
  },
);

// Session atoms

export const commandPaletteOpenAtom = atom(false);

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
