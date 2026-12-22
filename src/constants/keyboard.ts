// Letter shortcuts are matched with `isLetterKey`, so they work on any keyboard layout. All of them take Cmd (Apple) or
// Ctrl.
export const COMMAND_PALETTE_SHORTCUT_KEY = "k";
// With Shift: the command palette on its actions, as in VS Code.
export const ACTION_PALETTE_SHORTCUT_KEY = "p";
export const SAVE_SHORTCUT_KEY = "s";
export const SIDEBAR_SHORTCUT_KEY = "b";

// `KeyboardEvent.key` values the app reads; the DOM types `key` as a plain string.
export const KEYS = {
  enter: "Enter",
  slash: "/",
  arrowDown: "ArrowDown",
  arrowUp: "ArrowUp",
  arrowLeft: "ArrowLeft",
  arrowRight: "ArrowRight",
} as const;
