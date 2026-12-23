import { useTranslation } from "react-i18next";
import type { ParseKeysWithoutVariables } from "i18next";

import { DialogBody } from "~/components/dialog-body";
import { ShortcutKey } from "~/components/shortcut-key";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { FORMATTING_KEYS, KEYS } from "~/constants/keyboard";
import { getShortcutLabel, SHORTCUT_LABELS } from "~/lib/keyboard";
import { isApple } from "~/lib/utils";

type ShortcutGroup = {
  title: ParseKeysWithoutVariables;
  shortcuts: readonly {
    label: ParseKeysWithoutVariables;
    keys: readonly string[];
  }[];
};

const SHORTCUT_GROUPS = [
  {
    title: "commandApp",
    shortcuts: [
      { label: "commandOpen", keys: [SHORTCUT_LABELS.commandPalette] },
      { label: "shortcutsActions", keys: [SHORTCUT_LABELS.actionPalette] },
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
        label: "formatInlineCode",
        keys: [getShortcutLabel(FORMATTING_KEYS.inlineCode)],
      },
      { label: "formatLink", keys: [getShortcutLabel(FORMATTING_KEYS.link)] },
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
      {
        label: "shortcutsOpenAtCursor",
        keys: [getShortcutLabel("Alt-Enter")],
      },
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

type ShortcutsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("shortcutsTitle")}</DialogTitle>
          <DialogDescription>{t("shortcutsDescription")}</DialogDescription>
        </DialogHeader>
        {/* Focusable, so the keys scroll it: there is nothing in it to focus. */}
        <DialogBody
          tabIndex={0}
          role="region"
          aria-label={t("shortcutsTitle")}
          className="gap-8 outline-none @2xl:columns-2"
        >
          {SHORTCUT_GROUPS.map(({ title, shortcuts }) => (
            <section key={title} className="mb-6 break-inside-avoid">
              <h3 className="mb-1 font-medium text-muted-foreground">
                {t(title)}
              </h3>
              <dl className="divide-y">
                {shortcuts.map(({ label, keys }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 py-1.5"
                  >
                    <dt>{t(label)}</dt>
                    <dd className="flex shrink-0 gap-1">
                      {keys.map((key) => (
                        <ShortcutKey key={key} className="ml-0 tracking-normal">
                          {key}
                        </ShortcutKey>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
