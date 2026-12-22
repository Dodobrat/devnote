import { atom, useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";

import { WELCOME_TEXT } from "~/constants";
import { type ThemeModeKey } from "~/context";
import { type NoteSchemaType } from "~/types/notes";

// MARK: Store keys

export const storeKeys = {
  theme: "devnote.theme",
  sidebar: "devnote.sidebar",
  sidebarLinksVariant: "devnote.sidebar.links.variant",
  editorAutosave: "devnote.editor.autosave",
  editorLastOpenedNote: "devnote.editor.lastOpenedNote",
  editorWelcomeNote: "devnote.editor.note.welcome",
  editorContainedWidth: "devnote.editor.containedWidth",
} as const;

// MARK: Persisting Atoms

const themeAtom = atomWithStorage<ThemeModeKey>(storeKeys.theme, "system");
export function useThemeAtom() {
  return useAtom(themeAtom);
}

const sidebarAtom = atomWithStorage(storeKeys.sidebar, true);
export function useSidebarAtom() {
  return useAtom(sidebarAtom);
}

type SidebarVariant = "default" | "minimal" | "dense";
// prettier-ignore
const sidebarLinksVariantAtom = atomWithStorage<SidebarVariant>(storeKeys.sidebarLinksVariant, "default");
export function useSidebarLinksVariantAtom() {
  return useAtom(sidebarLinksVariantAtom);
}

const autosaveAtom = atomWithStorage(storeKeys.editorAutosave, true);
export function useEditorAutosaveAtom() {
  return useAtom(autosaveAtom);
}

const lastOpenedNoteAtom = atomWithStorage(storeKeys.editorLastOpenedNote, "");
export function useLastOpenedNoteAtom() {
  return useAtom(lastOpenedNoteAtom);
}

// prettier-ignore
const containedWidthAtom = atomWithStorage(storeKeys.editorContainedWidth, true);
export function useEditorContainedWidthAtom() {
  return useAtom(containedWidthAtom);
}

// prettier-ignore
const welcomeNoteAtom = atomWithStorage(storeKeys.editorWelcomeNote, WELCOME_TEXT);
export function useEditorWelcomeNoteAtom() {
  return useAtom(welcomeNoteAtom);
}

// MARK: Temporary Atoms

const noteAtom = atom("");
export function useEditorNoteAtom() {
  return useAtom(noteAtom);
}

const notePrevStateAtom = atom("");
export function useEditorNotePrevStateAtom() {
  return useAtom(notePrevStateAtom);
}

const commandPaletteOpenAtom = atom(false);
export function useCommandPaletteOpenAtom() {
  return useAtom(commandPaletteOpenAtom);
}

const bulkDeleteNotesModeEnabledAtom = atom(false);
export function useBulkDeleteNotesModeEnabledAtom() {
  return useAtom(bulkDeleteNotesModeEnabledAtom);
}
const bulkDeleteNotesAtom = atom<Set<string>>(new Set<string>());
export function useBulkDeleteNotesAtom() {
  return useAtom(bulkDeleteNotesAtom);
}

const exportNotesModeEnabledAtom = atom(false);
export function useExportNotesModeEnabledAtom() {
  return useAtom(exportNotesModeEnabledAtom);
}
const toExportNotesAtom = atom<Record<string, NoteSchemaType>>({});
export function useToExportNotesAtom() {
  return useAtom(toExportNotesAtom);
}
