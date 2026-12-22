import { atom, createStore } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import z from "zod";

import { PINNED_FOLDER_ID } from "~/constants/folders";
import { WELCOME_TEXT } from "~/constants/welcome-text";
import type { Note } from "~/schemas/notes/notes";
import { themeSchema } from "~/schemas/preferences";

export const jotaiStore = createStore();

// Keys of the persisted atoms in `localStorage`. Users have their settings under them, so they never change.
const storeKeys = {
  theme: "devnote.theme",
  sidebarOpen: "devnote.sidebar",
  installButton: "devnote.sidebar.installButton",
  openFolders: "devnote.sidebar.openFolders",
  autosave: "devnote.editor.autosave",
  lastOpenedNote: "devnote.editor.lastOpenedNote",
  welcomeNote: "devnote.editor.note.welcome",
  containedWidth: "devnote.editor.containedWidth",
} as const;

// Plain `atomWithStorage` takes whatever localStorage holds when it mounts and when another tab writes, even if its
// initial value was checked. Here every read is checked against `schema`, and `defaultValue` replaces a bad one.
// (Jotai's `withStorageValidator` covers the reads but not the other-tab updates.)
const atomWithValidatedStorage = <T>(
  key: string,
  schema: z.ZodType<T>,
  defaultValue: T,
) => {
  const jsonStorage = createJSONStorage<T>(() => localStorage);
  // Missing, unreadable and not JSON count as bad too.
  const getItem = () => {
    try {
      return schema.parse(JSON.parse(localStorage.getItem(key) ?? ""));
    } catch {
      return defaultValue;
    }
  };

  return atomWithStorage(
    key,
    defaultValue,
    {
      ...jsonStorage,
      getItem,
      subscribe: (_key, callback, initialValue) =>
        jsonStorage.subscribe?.(key, () => callback(getItem()), initialValue) ??
        (() => {}),
    },
    { getOnInit: true },
  );
};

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
