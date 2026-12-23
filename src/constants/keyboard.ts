// Letter shortcuts are matched with `isLetterKey`, so they work on any keyboard layout. All of them take Cmd (Apple) or
// Ctrl.
export const COMMAND_PALETTE_SHORTCUT_KEY = "k";
// As in VS Code: the command palette to find a note, and with Shift on its actions.
export const QUICK_OPEN_SHORTCUT_KEY = "p";
export const ACTION_PALETTE_SHORTCUT_KEY = "p";
// With Shift: the command palette on the text of the notes. Without it the editor searches in the open one.
export const FIND_IN_NOTES_SHORTCUT_KEY = "f";
export const SAVE_SHORTCUT_KEY = "s";
export const SIDEBAR_SHORTCUT_KEY = "b";

// The formats of the text, as keys of a CodeMirror keymap. Bold and italic are those of every editor, the others take Shift
// and the headings Alt. The only ones that CodeMirror has too are Mod-i, which selects the parent syntax, and on Apple
// devices Mod-Shift-u, which redoes a selection: both say little in a text. Inline code is not on the usual Mod-e: the Claude
// extension opens with it, and a page never gets the keys of a browser extension. A link is not on the usual Mod-k: that is
// the command palette, also in the text.
export const FORMATTING_KEYS = {
  bold: "Mod-b",
  italic: "Mod-i",
  strikethrough: "Mod-Shift-x",
  highlight: "Mod-Shift-h",
  inlineCode: "Mod-Shift-e",
  link: "Mod-Shift-u",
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
  quote: "Mod-Shift-.",
  footnote: "Mod-Alt-f",
  // CodeMirror's own, which every code editor has.
  comment: "Mod-/",
  // With Shift alone, the block is run.
  runnableCode: "Mod-Shift-Enter",
  taskDone: "Mod-Alt-Enter",
  taskStarted: "Mod-Alt-Shift-Enter",
} as const;

// As in a notebook. Only in a block of code that can be run: everywhere else it is a new line.
export const RUN_CODE_KEY = "Shift-Enter";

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
