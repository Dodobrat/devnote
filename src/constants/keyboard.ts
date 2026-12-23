// Letter shortcuts are matched with `isLetterKey`, so they work on any keyboard layout. All of them take Cmd (Apple) or
// Ctrl.
export const COMMAND_PALETTE_SHORTCUT_KEY = "k";
// With Shift: the command palette on its actions, as in VS Code.
export const ACTION_PALETTE_SHORTCUT_KEY = "p";
export const SAVE_SHORTCUT_KEY = "s";
export const SIDEBAR_SHORTCUT_KEY = "b";

// The formats of the text, as keys of a CodeMirror keymap. They are those of rich text editors. None of them is one that
// CodeMirror has for editing code, but Mod-i: it selects the parent syntax, which says little in a text. Inline code is
// not on the usual Mod-e: the Claude extension opens with it, and a page never gets the keys of a browser extension.
export const FORMATTING_KEYS = {
  bold: "Mod-b",
  italic: "Mod-i",
  strikethrough: "Mod-Shift-x",
  inlineCode: "Mod-Shift-e",
  link: "Mod-k",
  text: "Mod-Alt-0",
  heading1: "Mod-Alt-1",
  heading2: "Mod-Alt-2",
  heading3: "Mod-Alt-3",
  heading4: "Mod-Alt-4",
  heading5: "Mod-Alt-5",
  heading6: "Mod-Alt-6",
  numberedList: "Mod-Shift-7",
  bulletList: "Mod-Shift-8",
  taskList: "Mod-Shift-9",
  taskDone: "Mod-Alt-Enter",
  taskStarted: "Mod-Alt-Shift-Enter",
} as const;

// `KeyboardEvent.key` values the app reads; the DOM types `key` as a plain string.
export const KEYS = {
  enter: "Enter",
  escape: "Escape",
  slash: "/",
  arrowDown: "ArrowDown",
  arrowUp: "ArrowUp",
  arrowLeft: "ArrowLeft",
  arrowRight: "ArrowRight",
} as const;
