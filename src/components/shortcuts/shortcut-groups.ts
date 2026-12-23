import type { ParseKeysWithoutVariables } from "i18next";

import { FORMATTING_KEYS, KEYS, RUN_CODE_KEY } from "~/constants/keyboard";
import { getShortcutLabel, SHORTCUT_LABELS } from "~/lib/keyboard";
import { isApple } from "~/lib/utils";

type ShortcutGroup = {
  title: ParseKeysWithoutVariables;
  shortcuts: readonly {
    label: ParseKeysWithoutVariables;
    keys: readonly string[];
  }[];
};

// Every shortcut there is, as the dialog lists them.
export const SHORTCUT_GROUPS = [
  {
    title: "commandApp",
    shortcuts: [
      {
        label: "commandOpen",
        keys: [SHORTCUT_LABELS.commandPalette, SHORTCUT_LABELS.quickOpen],
      },
      { label: "shortcutsActions", keys: [SHORTCUT_LABELS.actionPalette] },
      { label: "commandFindInNotes", keys: [SHORTCUT_LABELS.findInNotes] },
      { label: "navNewNote", keys: [SHORTCUT_LABELS.newNote] },
      { label: "editorSave", keys: [SHORTCUT_LABELS.saveNote] },
      { label: "notesSearch", keys: [SHORTCUT_LABELS.searchNotes] },
      { label: "sidebarToggle", keys: [SHORTCUT_LABELS.toggleSidebar] },
    ],
  },
  {
    title: "shortcutsNotesList",
    shortcuts: [
      {
        label: "shortcutsBrowse",
        keys: [
          getShortcutLabel(KEYS.arrowUp),
          getShortcutLabel(KEYS.arrowDown),
        ],
      },
      {
        label: "shortcutsToggleFolder",
        keys: [
          getShortcutLabel(KEYS.arrowRight),
          getShortcutLabel(KEYS.arrowLeft),
        ],
      },
      {
        label: "shortcutsMoveItem",
        keys: [
          getShortcutLabel("Alt-ArrowUp"),
          getShortcutLabel("Alt-ArrowDown"),
        ],
      },
    ],
  },
  {
    title: "editorToolbar",
    shortcuts: [
      { label: "formatBold", keys: [getShortcutLabel(FORMATTING_KEYS.bold)] },
      {
        label: "formatItalic",
        keys: [getShortcutLabel(FORMATTING_KEYS.italic)],
      },
      {
        label: "formatStrikethrough",
        keys: [getShortcutLabel(FORMATTING_KEYS.strikethrough)],
      },
      {
        label: "formatHighlight",
        keys: [getShortcutLabel(FORMATTING_KEYS.highlight)],
      },
      {
        label: "formatInlineCode",
        keys: [getShortcutLabel(FORMATTING_KEYS.inlineCode)],
      },
      { label: "formatLink", keys: [getShortcutLabel(FORMATTING_KEYS.link)] },
      {
        label: "formatComment",
        keys: [getShortcutLabel(FORMATTING_KEYS.comment)],
      },
      {
        label: "formatFootnote",
        keys: [getShortcutLabel(FORMATTING_KEYS.footnote)],
      },
      {
        label: "formatRunnableCode",
        keys: [getShortcutLabel(FORMATTING_KEYS.runnableCode)],
      },
      { label: "formatText", keys: [getShortcutLabel(FORMATTING_KEYS.text)] },
      {
        label: "shortcutsHeadings",
        keys: [`${getShortcutLabel(FORMATTING_KEYS.heading1)} – 6`],
      },
      {
        label: "formatNumberedList",
        keys: [getShortcutLabel(FORMATTING_KEYS.numberedList)],
      },
      {
        label: "formatBulletList",
        keys: [getShortcutLabel(FORMATTING_KEYS.bulletList)],
      },
      {
        label: "formatTaskList",
        keys: [getShortcutLabel(FORMATTING_KEYS.taskList)],
      },
      { label: "formatQuote", keys: [getShortcutLabel(FORMATTING_KEYS.quote)] },
      {
        label: "shortcutsTaskDone",
        keys: [getShortcutLabel(FORMATTING_KEYS.taskDone)],
      },
      {
        label: "shortcutsTaskStarted",
        keys: [getShortcutLabel(FORMATTING_KEYS.taskStarted)],
      },
    ],
  },
  {
    // Most of these are CodeMirror's own. It has more of them: here are those that are useful in a note.
    title: "shortcutsEditing",
    shortcuts: [
      { label: "shortcutsUndo", keys: [getShortcutLabel("Mod-z")] },
      {
        label: "shortcutsRedo",
        keys: [getShortcutLabel(isApple ? "Mod-Shift-z" : "Mod-y")],
      },
      { label: "editorSearch", keys: [getShortcutLabel("Mod-f")] },
      { label: "editorGoToLine", keys: [getShortcutLabel("Mod-Alt-g")] },
      {
        label: "shortcutsCompletions",
        keys: [getShortcutLabel("Ctrl-Space")],
      },
      {
        label: "shortcutsOpenAtCursor",
        keys: [getShortcutLabel("Alt-Enter")],
      },
      { label: "shortcutsBoardDone", keys: [SHORTCUT_LABELS.saveNote] },
      { label: "shortcutsRunCode", keys: [getShortcutLabel(RUN_CODE_KEY)] },
      {
        label: "shortcutsIndent",
        keys: [getShortcutLabel("Tab"), getShortcutLabel("Shift-Tab")],
      },
      { label: "shortcutsSelectLine", keys: [getShortcutLabel("Mod-l")] },
      { label: "shortcutsSelectNext", keys: [getShortcutLabel("Mod-d")] },
      {
        label: "shortcutsMoveLine",
        keys: [
          getShortcutLabel("Alt-ArrowUp"),
          getShortcutLabel("Alt-ArrowDown"),
        ],
      },
      {
        label: "shortcutsCopyLine",
        keys: [
          getShortcutLabel("Shift-Alt-ArrowUp"),
          getShortcutLabel("Shift-Alt-ArrowDown"),
        ],
      },
      { label: "shortcutsDeleteLine", keys: [getShortcutLabel("Mod-Shift-k")] },
      {
        label: "shortcutsAddCursor",
        keys: [
          getShortcutLabel("Mod-Alt-ArrowUp"),
          getShortcutLabel("Mod-Alt-ArrowDown"),
        ],
      },
    ],
  },
] as const satisfies readonly ShortcutGroup[];
