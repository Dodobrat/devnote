import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { SaveIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { SAVE_NOTE_BUTTON_ID } from "~/constants/note-editor";

type SaveNoteButtonProps = {
  isDirty: boolean;
  disabled?: boolean;
  onSave: () => void;
};

export function SaveNoteButton({
  isDirty,
  disabled,
  onSave,
}: SaveNoteButtonProps) {
  const { t } = useTranslation();

  return (
    <IconActionButton
      id={SAVE_NOTE_BUTTON_ID}
      label={t("editorSave")}
      className="relative"
      disabled={disabled}
      onClick={onSave}
    >
      <SaveIcon />
      <span
        aria-hidden
        className={cn(
          "absolute -top-1 -right-1 size-2.5 rounded-full bg-primary ring-2 ring-background transition-transform",
          !isDirty && "scale-0",
        )}
      />
    </IconActionButton>
  );
}
