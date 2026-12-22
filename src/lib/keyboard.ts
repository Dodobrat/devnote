import {
  ACTION_PALETTE_SHORTCUT_KEY,
  COMMAND_PALETTE_SHORTCUT_KEY,
  KEYS,
  SAVE_SHORTCUT_KEY,
  SIDEBAR_SHORTCUT_KEY,
} from "~/constants/keyboard";
import { isApple } from "~/lib/utils";

type ShortcutEvent = Pick<
  KeyboardEvent,
  "key" | "code" | "metaKey" | "ctrlKey" | "shiftKey"
>;

const LATIN_LETTER = /^[a-z]$/;

// The letter of a shortcut, as the key is labelled on a Latin layout. A layout without Latin letters (Bulgarian) types
// its own letter, so there the shortcut is the key that has `letter` on a US keyboard.
export function isLetterKey(
  { key, code }: Pick<KeyboardEvent, "key" | "code">,
  letter: string,
) {
  const typed = key.toLowerCase();
  return LATIN_LETTER.test(typed)
    ? typed === letter
    : code === `Key${letter.toUpperCase()}`;
}

// ⌘ on Apple devices, where Ctrl+letter moves the cursor in text fields; Ctrl elsewhere.
const hasModifierKey = ({ metaKey, ctrlKey }: ShortcutEvent) =>
  isApple ? metaKey : ctrlKey;

export function isCommandPaletteKey(event: ShortcutEvent) {
  return (
    hasModifierKey(event) &&
    !event.shiftKey &&
    isLetterKey(event, COMMAND_PALETTE_SHORTCUT_KEY)
  );
}

export function isActionPaletteKey(event: ShortcutEvent) {
  return (
    hasModifierKey(event) &&
    event.shiftKey &&
    isLetterKey(event, ACTION_PALETTE_SHORTCUT_KEY)
  );
}

export function isSaveKey(event: ShortcutEvent) {
  return hasModifierKey(event) && isLetterKey(event, SAVE_SHORTCUT_KEY);
}

export function isSidebarKey(event: ShortcutEvent) {
  return hasModifierKey(event) && isLetterKey(event, SIDEBAR_SHORTCUT_KEY);
}

export function isSearchNotesKey({
  key,
  metaKey,
  ctrlKey,
  altKey,
}: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey">) {
  return key === KEYS.slash && !metaKey && !ctrlKey && !altKey;
}

export function isNewNoteKey(event: ShortcutEvent) {
  return hasModifierKey(event) && event.key === KEYS.enter;
}

const MODIFIER_LABEL = isApple ? "⌘" : "Ctrl";

// The shortcuts as they are shown to the user.
export const SHORTCUT_LABELS = {
  commandPalette: `${MODIFIER_LABEL} + K`,
  newNote: `${MODIFIER_LABEL} + Enter`,
  saveNote: `${MODIFIER_LABEL} + S`,
  toggleSidebar: `${MODIFIER_LABEL} + B`,
  searchNotes: KEYS.slash,
} as const;
