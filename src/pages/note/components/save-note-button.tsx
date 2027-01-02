import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { SaveIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { SAVE_NOTE_BUTTON_ID } from "~/constants/note-editor";
import { SHORTCUT_LABELS } from "~/lib/keyboard";

type SaveNoteButtonProps = {
  isDirty: boolean;
  onSave: () => void;
} & Pick<React.ComponentProps<typeof IconActionButton>, "disabled" | "variant">;

export function SaveNoteButton({
  isDirty,
  disabled,
  variant,
  onSave,
}: SaveNoteButtonProps) {
  const { t } = useTranslation();

  return (
    <IconActionButton
      id={SAVE_NOTE_BUTTON_ID}
      label={t("editorSave")}
      shortcut={SHORTCUT_LABELS.saveNote}
      className="relative"
      disabled={disabled}
      variant={variant}
      onClick={onSave}
    >
      <SaveIcon />
      <span
        aria-hidden
        className={cn(
          "absolute size-2.5 rounded-full bg-primary ring-2 ring-background transition-transform",
          // On the corner of the button, or of its icon when that is all there is to see.
          variant === "ghost" ? "top-0.5 left-0.5" : "-top-1 -left-1",
          !isDirty && "scale-0",
        )}
      />
    </IconActionButton>
  );
}
