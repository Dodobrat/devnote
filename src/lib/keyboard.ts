import {
  ACTION_PALETTE_SHORTCUT_KEY,
  COMMAND_PALETTE_SHORTCUT_KEY,
  FIND_IN_NOTES_SHORTCUT_KEY,
  KEYS,
  QUICK_OPEN_SHORTCUT_KEY,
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
    (isLetterKey(event, COMMAND_PALETTE_SHORTCUT_KEY) ||
      isLetterKey(event, QUICK_OPEN_SHORTCUT_KEY))
  );
}

export function isActionPaletteKey(event: ShortcutEvent) {
  return (
    hasModifierKey(event) &&
    event.shiftKey &&
    isLetterKey(event, ACTION_PALETTE_SHORTCUT_KEY)
  );
}

export function isFindInNotesKey(event: ShortcutEvent) {
  return (
    hasModifierKey(event) &&
    event.shiftKey &&
    isLetterKey(event, FIND_IN_NOTES_SHORTCUT_KEY)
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

const SHIFT = "Shift";
const MODIFIER_LABEL = isApple ? "⌘" : "Ctrl";

const KEY_LABELS = new Map<string, string>([
  ["Mod", MODIFIER_LABEL],
  ["Alt", isApple ? "⌥" : "Alt"],
  [KEYS.arrowUp, "↑"],
  [KEYS.arrowDown, "↓"],
  [KEYS.arrowLeft, "←"],
  [KEYS.arrowRight, "→"],
]);

// A key of a CodeMirror keymap (`Mod-Shift-x`) as it is shown to the user.
export function getShortcutLabel(key: string) {
  return key
    .split("-")
    .map(
      (part) =>
        KEY_LABELS.get(part) ?? (part.length === 1 ? part.toUpperCase() : part),
    )
    .join(" + ");
}

// The modifiers held down, as in a key of a CodeMirror keymap (`Mod-Shift`). Empty without Mod: every format takes it.
export function getHeldModifiers(event: ShortcutEvent & { altKey: boolean }) {
  if (!hasModifierKey(event)) return "";
  return ["Mod", event.altKey && "Alt", event.shiftKey && SHIFT]
    .filter(Boolean)
    .join("-");
}

const SHORT_KEY_LABELS = new Map<string, string>([
  [SHIFT, "⇧"],
  [KEYS.enter, "↵"],
]);

// What is left to press of a shortcut (`Mod-Shift-x`) while `heldModifiers` are down, short enough to fit below an icon.
// Nothing when they are not part of it.
export function getRemainingShortcutLabel({
  key,
  heldModifiers,
}: {
  key: string;
  heldModifiers: string;
}) {
  const parts = key.split("-");
  const held = heldModifiers.split("-");
  if (!held.every((modifier) => parts.includes(modifier))) return undefined;
  return parts
    .filter((part) => !held.includes(part))
    .map((part) => SHORT_KEY_LABELS.get(part) ?? getShortcutLabel(part))
    .join(" ");
}

// The shortcuts as they are shown to the user.
export const SHORTCUT_LABELS = {
  commandPalette: `${MODIFIER_LABEL} + K`,
  quickOpen: `${MODIFIER_LABEL} + P`,
  actionPalette: `${MODIFIER_LABEL} + Shift + P`,
  findInNotes: `${MODIFIER_LABEL} + Shift + F`,
  newNote: `${MODIFIER_LABEL} + Enter`,
  saveNote: `${MODIFIER_LABEL} + S`,
  toggleSidebar: `${MODIFIER_LABEL} + B`,
  searchNotes: KEYS.slash,
} as const;
