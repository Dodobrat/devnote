import { atom, createStore } from "jotai";
import z from "zod";

import { PINNED_FOLDER_ID } from "~/constants/folders";
import { WELCOME_TEXT } from "~/constants/welcome-text";
import type { Note } from "~/schemas/notes/notes";
import { themeSchema } from "~/schemas/preferences";

import { storeKeys } from "./storage-keys";
import { atomWithValidatedStorage } from "./utils";

export const jotaiStore = createStore();

// Persisted atoms

export const themeAtom = atomWithValidatedStorage(
  storeKeys.theme,
  themeSchema,
  "system",
);

export const sidebarOpenAtom = atomWithValidatedStorage(
  storeKeys.sidebarOpen,
  z.boolean(),
  true,
);

// Whether the sidebar may offer to install the app.
export const installButtonAtom = atomWithValidatedStorage(
  storeKeys.installButton,
  z.boolean(),
  true,
);

// The ids of the folders whose content the sidebar shows.
export const openFoldersAtom = atomWithValidatedStorage(
  storeKeys.openFolders,
  z.array(z.string()),
  [PINNED_FOLDER_ID],
);

export const autosaveAtom = atomWithValidatedStorage(
  storeKeys.autosave,
  z.boolean(),
  true,
);

export const containedWidthAtom = atomWithValidatedStorage(
  storeKeys.containedWidth,
  z.boolean(),
  true,
);

export const welcomeNoteAtom = atomWithValidatedStorage(
  storeKeys.welcomeNote,
  z.string(),
  WELCOME_TEXT,
);

// The id of the note the app opens on; empty when there is none.
export const lastOpenedNoteAtom = atomWithValidatedStorage(
  storeKeys.lastOpenedNote,
  z.string(),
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

// The sidebar's notes are picked for a bulk action instead of opened; `null` when they are not.
export type NotesSelection = {
  action: "delete" | "export";
  ids: ReadonlySet<Note["id"]>;
};
export const notesSelectionAtom = atom<NotesSelection | null>(null);

// The browser's own install prompt, kept until the user asks for it.
export const installPromptAtom = atom<BeforeInstallPromptEvent | null>(null);
