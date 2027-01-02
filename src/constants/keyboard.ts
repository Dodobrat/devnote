import type {
  EditingKey,
  HotkeyChord,
  LetterKey,
  NavigationKey,
  NumberKey,
  SymbolKey,
} from "@tanstack/react-hotkeys";

import { isApple } from "~/lib/utils";

// The shortcuts of the app, for `useHotkey`. Mod is Cmd on Apple devices and Ctrl elsewhere.
export const APP_HOTKEYS = {
  commandPalette: "Mod+K",
  // As in VS Code: the command palette to find a note, and with Shift on its actions.
  quickOpen: "Mod+P",
  actionPalette: "Mod+Shift+P",
  // The command palette on the text of the notes. Without Shift the editor searches in the open one.
  findInNotes: "Mod+Shift+F",
  newNote: "Mod+Enter",
  saveNote: "Mod+S",
  toggleSidebar: "Mod+B",
  zenMode: "Mod+.",
  searchNotes: "/",
} as const satisfies Record<string, HotkeyChord>;

// A key as CodeMirror writes it: `Mod-Shift-x`, where TanStack Hotkeys has `Mod+Shift+X`. CodeMirror takes any string, and a key with
// a typo never runs.
type EditorKeyName =
  Lowercase<LetterKey> | NumberKey | SymbolKey | NavigationKey | EditingKey;
type EditorModifiers =
  | "Mod"
  | "Ctrl"
  | "Alt"
  | "Shift"
  | "Mod-Alt"
  | "Ctrl-Alt"
  | "Ctrl-Shift"
  | "Mod-Shift"
  | "Shift-Alt"
  | "Mod-Alt-Shift";
export type EditorKey = EditorKeyName | `${EditorModifiers}-${EditorKeyName}`;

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
} as const satisfies Record<string, EditorKey>;

// The other keys of the editor that are shown to the user too.
export const EDITOR_KEYS = {
  addCursorAbove: "Mod-Alt-ArrowUp",
  addCursorBelow: "Mod-Alt-ArrowDown",
  goToLine: "Mod-Alt-g",
  openAtCursor: "Alt-Enter",
  // As in a notebook. Only in a block of code that can be run: everywhere else it is a new line.
  runCode: "Shift-Enter",
  selectLine: "Mod-l",
  // A list of tasks as text or as a board. Takes the place of the bookmarks bar of a browser, or of its toolbar.
  taskView: "Mod-Shift-b",
  // Those of CodeMirror on Apple devices. Elsewhere all of them is not on its Ctrl-Alt: that is AltGr on Windows, which many keyboards
  // take to type a bracket.
  collapseSection: isApple ? "Mod-Alt-[" : "Ctrl-Shift-[",
  expandSection: isApple ? "Mod-Alt-]" : "Ctrl-Shift-]",
  collapseAllSections: isApple ? "Ctrl-Alt-[" : "Shift-Alt-[",
  expandAllSections: isApple ? "Ctrl-Alt-]" : "Shift-Alt-]",
} as const satisfies Record<string, EditorKey>;
