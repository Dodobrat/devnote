import type {
  EditingKey,
  HotkeyChord,
  NavigationKey,
  NumberKey,
} from "@tanstack/react-hotkeys";

import { APP_HOTKEYS, type EditorKey } from "~/constants/keyboard";
import { isApple } from "~/lib/utils";

// Whether this is the key that was pressed. The DOM types `key` as a plain string, so a typo in a comparison would compile. Not
// for the space bar, whose `key` is a space.
export function isKey(
  { key }: Pick<KeyboardEvent, "key">,
  name: NavigationKey | Exclude<EditingKey, "Space">,
) {
  return key === name;
}

type LabeledKey = "Mod" | "Alt" | "Shift" | NavigationKey | EditingKey;

const KEY_LABELS = new Map<string, string>(
  Object.entries({
    Mod: isApple ? "⌘" : "Ctrl",
    Alt: isApple ? "⌥" : "Alt",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
  } satisfies Partial<Record<LabeledKey, string>>),
);

const getKeyLabel = (key: string) =>
  KEY_LABELS.get(key) ?? (key.length === 1 ? key.toUpperCase() : key);

// A key of the editor (`Mod-Shift-x`), a hotkey of the app (`Mod+Shift+X`), or the first and last key of a row (`Mod-Alt-1 – 6`).
export type Shortcut = EditorKey | HotkeyChord | `${EditorKey} – ${NumberKey}`;

// A shortcut as it is shown to the user.
export function getShortcutLabel(shortcut: Shortcut) {
  return shortcut.split(/[-+]/).map(getKeyLabel).join(" + ");
}

export type HeldModifiers =
  "" | "Mod" | "Mod-Alt" | "Mod-Shift" | "Mod-Alt-Shift";

// The modifiers held down, as in a key of the editor. Empty without Mod: every format takes it.
export function getHeldModifiers(event: KeyboardEvent): HeldModifiers {
  if (!(isApple ? event.metaKey : event.ctrlKey)) return "";
  if (event.altKey) return event.shiftKey ? "Mod-Alt-Shift" : "Mod-Alt";
  return event.shiftKey ? "Mod-Shift" : "Mod";
}

const SHORT_KEY_LABELS = new Map<string, string>(
  Object.entries({
    Shift: "⇧",
    Enter: "↵",
  } satisfies Partial<Record<LabeledKey, string>>),
);

// What is left to press of a shortcut (`Mod-Shift-x`) while `heldModifiers` are down, short enough to fit below an icon.
// Nothing when they are not part of it.
export function getRemainingShortcutLabel({
  key,
  heldModifiers,
}: {
  key: EditorKey;
  heldModifiers: HeldModifiers;
}) {
  const parts = key.split("-");
  const held = heldModifiers.split("-");
  if (!held.every((modifier) => parts.includes(modifier))) return undefined;
  return parts
    .filter((part) => !held.includes(part))
    .map((part) => SHORT_KEY_LABELS.get(part) ?? getKeyLabel(part))
    .join(" ");
}

// The shortcuts of the app as they are shown to the user.
export const SHORTCUT_LABELS = {
  commandPalette: getShortcutLabel(APP_HOTKEYS.commandPalette),
  quickOpen: getShortcutLabel(APP_HOTKEYS.quickOpen),
  actionPalette: getShortcutLabel(APP_HOTKEYS.actionPalette),
  findInNotes: getShortcutLabel(APP_HOTKEYS.findInNotes),
  newNote: getShortcutLabel(APP_HOTKEYS.newNote),
  saveNote: getShortcutLabel(APP_HOTKEYS.saveNote),
  toggleSidebar: getShortcutLabel(APP_HOTKEYS.toggleSidebar),
  searchNotes: getShortcutLabel(APP_HOTKEYS.searchNotes),
} as const;
