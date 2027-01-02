import type { ParseKeysWithoutVariables } from "i18next";

import {
  APP_HOTKEYS,
  EDITOR_KEYS,
  FORMATTING_KEYS,
} from "~/constants/keyboard";
import type { Shortcut } from "~/lib/keyboard";
import { isApple } from "~/lib/utils";

type ShortcutGroup = {
  title: ParseKeysWithoutVariables;
  shortcuts: readonly {
    label: ParseKeysWithoutVariables;
    keys: readonly Shortcut[];
  }[];
};

// Every shortcut there is, as the dialog lists them.
export const SHORTCUT_GROUPS = [
  {
    title: "commandApp",
    shortcuts: [
      {
        label: "commandOpen",
        keys: [APP_HOTKEYS.commandPalette, APP_HOTKEYS.quickOpen],
      },
      { label: "shortcutsActions", keys: [APP_HOTKEYS.actionPalette] },
      { label: "commandFindInNotes", keys: [APP_HOTKEYS.findInNotes] },
      { label: "navNewNote", keys: [APP_HOTKEYS.newNote] },
      { label: "editorSave", keys: [APP_HOTKEYS.saveNote] },
      { label: "notesSearch", keys: [APP_HOTKEYS.searchNotes] },
      { label: "sidebarToggle", keys: [APP_HOTKEYS.toggleSidebar] },
      { label: "commandToggleZenMode", keys: [APP_HOTKEYS.zenMode] },
    ],
  },
  {
    title: "shortcutsNotesList",
    shortcuts: [
      {
        label: "shortcutsBrowse",
        keys: ["ArrowUp", "ArrowDown"],
      },
      {
        label: "shortcutsToggleFolder",
        keys: ["ArrowRight", "ArrowLeft"],
      },
      {
        label: "shortcutsMoveItem",
        keys: ["Alt-ArrowUp", "Alt-ArrowDown"],
      },
    ],
  },
  {
    title: "navMap",
    shortcuts: [
      {
        label: "shortcutsNearestNote",
        keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
      },
    ],
  },
  {
    title: "taskBoard",
    shortcuts: [
      { label: "shortcutsTaskView", keys: [EDITOR_KEYS.taskView] },
      {
        label: "shortcutsWalkTasks",
        keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
      },
      { label: "shortcutsEditTask", keys: ["Enter"] },
      { label: "shortcutsDeleteTask", keys: ["Delete", "Backspace"] },
      {
        label: "shortcutsMoveTask",
        keys: ["Alt-ArrowLeft", "Alt-ArrowRight"],
      },
      {
        label: "shortcutsReorderTask",
        keys: ["Alt-ArrowUp", "Alt-ArrowDown"],
      },
    ],
  },
  {
    title: "editorToolbar",
    shortcuts: [
      { label: "formatBold", keys: [FORMATTING_KEYS.bold] },
      {
        label: "formatItalic",
        keys: [FORMATTING_KEYS.italic],
      },
      {
        label: "formatStrikethrough",
        keys: [FORMATTING_KEYS.strikethrough],
      },
      {
        label: "formatHighlight",
        keys: [FORMATTING_KEYS.highlight],
      },
      {
        label: "formatInlineCode",
        keys: [FORMATTING_KEYS.inlineCode],
      },
      { label: "formatLink", keys: [FORMATTING_KEYS.link] },
      {
        label: "formatComment",
        keys: [FORMATTING_KEYS.comment],
      },
      {
        label: "formatFootnote",
        keys: [FORMATTING_KEYS.footnote],
      },
      {
        label: "formatRunnableCode",
        keys: [FORMATTING_KEYS.runnableCode],
      },
      { label: "formatText", keys: [FORMATTING_KEYS.text] },
      {
        label: "shortcutsHeadings",
        keys: [`${FORMATTING_KEYS.heading1} – 6`],
      },
      {
        label: "formatNumberedList",
        keys: [FORMATTING_KEYS.numberedList],
      },
      {
        label: "formatBulletList",
        keys: [FORMATTING_KEYS.bulletList],
      },
      {
        label: "formatTaskList",
        keys: [FORMATTING_KEYS.taskList],
      },
      { label: "formatQuote", keys: [FORMATTING_KEYS.quote] },
      {
        label: "shortcutsTaskDone",
        keys: [FORMATTING_KEYS.taskDone],
      },
      {
        label: "shortcutsTaskStarted",
        keys: [FORMATTING_KEYS.taskStarted],
      },
    ],
  },
  {
    // Most of these are CodeMirror's own. It has more of them: here are those that are useful in a note.
    title: "shortcutsEditing",
    shortcuts: [
      { label: "shortcutsUndo", keys: ["Mod-z"] },
      {
        label: "shortcutsRedo",
        keys: [isApple ? "Mod-Shift-z" : "Mod-y"],
      },
      { label: "editorSearch", keys: ["Mod-f"] },
      { label: "editorGoToLine", keys: [EDITOR_KEYS.goToLine] },
      {
        label: "shortcutsSection",
        keys: [EDITOR_KEYS.collapseSection, EDITOR_KEYS.expandSection],
      },
      {
        label: "shortcutsAllSections",
        keys: [EDITOR_KEYS.collapseAllSections, EDITOR_KEYS.expandAllSections],
      },
      {
        label: "shortcutsCompletions",
        keys: ["Ctrl-Space"],
      },
      {
        label: "shortcutsOpenAtCursor",
        keys: [EDITOR_KEYS.openAtCursor],
      },
      { label: "shortcutsBoardDone", keys: [APP_HOTKEYS.saveNote] },
      { label: "shortcutsRunCode", keys: [EDITOR_KEYS.runCode] },
      {
        label: "shortcutsIndent",
        keys: ["Tab", "Shift-Tab"],
      },
      { label: "shortcutsSelectLine", keys: [EDITOR_KEYS.selectLine] },
      { label: "shortcutsSelectNext", keys: ["Mod-d"] },
      {
        label: "shortcutsMoveLine",
        keys: ["Alt-ArrowUp", "Alt-ArrowDown"],
      },
      {
        label: "shortcutsCopyLine",
        keys: ["Shift-Alt-ArrowUp", "Shift-Alt-ArrowDown"],
      },
      { label: "shortcutsDeleteLine", keys: ["Mod-Shift-k"] },
      {
        label: "shortcutsAddCursor",
        keys: [EDITOR_KEYS.addCursorAbove, EDITOR_KEYS.addCursorBelow],
      },
    ],
  },
] as const satisfies readonly ShortcutGroup[];
