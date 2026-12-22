import { getDatabase } from "~/api/database";
import {
  autosaveAtom,
  commandPaletteOpenAtom,
  jotaiStore,
  lastOpenedNoteAtom,
  notesSelectionAtom,
  welcomeNoteAtom,
} from "~/store/atoms";

const TEST_WELCOME_TEXT = "# Welcome";

// An empty app: no notes or tags, and the settings as a new user has them, but with a short text in a new note.
export async function clearStoredData() {
  const database = await getDatabase();
  await Promise.all([database.clear("notes"), database.clear("tags")]);
  localStorage.clear();
  jotaiStore.set(autosaveAtom, true);
  jotaiStore.set(lastOpenedNoteAtom, "");
  jotaiStore.set(welcomeNoteAtom, TEST_WELCOME_TEXT);
  jotaiStore.set(commandPaletteOpenAtom, false);
  jotaiStore.set(notesSelectionAtom, null);
}
