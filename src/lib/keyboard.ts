import { APP_HOTKEYS, KEYS } from "~/constants/keyboard";
import { isApple } from "~/lib/utils";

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

// A key of a CodeMirror keymap (`Mod-Shift-x`) or a hotkey of the app (`Mod+Shift+X`) as it is shown to the user.
export function getShortcutLabel(key: string) {
  return key
    .split(/[-+]/)
    .map(
      (part) =>
        KEY_LABELS.get(part) ?? (part.length === 1 ? part.toUpperCase() : part),
    )
    .join(" + ");
}

// The modifiers held down, as in a key of a CodeMirror keymap (`Mod-Shift`). Empty without Mod: every format takes it.
export function getHeldModifiers(event: KeyboardEvent) {
  if (!(isApple ? event.metaKey : event.ctrlKey)) return "";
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
