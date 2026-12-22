import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAtom } from "jotai";
import { RotateCcwIcon } from "lucide-react";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { IconActionButton } from "~/components/icon-action-button";
import { WELCOME_TEXT } from "~/constants/welcome-text";
import { welcomeNoteAtom } from "~/store/atoms";

import { useDraft } from "../hooks/use-draft";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

export function WelcomeNotePage() {
  const { t } = useTranslation();
  const [welcomeNote, setWelcomeNote] = useAtom(welcomeNoteAtom);
  const { draft, setDraft, isDirty } = useDraft(welcomeNote);
  const [isResetOpen, setIsResetOpen] = useState(false);

  const save = () => setWelcomeNote(draft);
  const reset = () => {
    setWelcomeNote(WELCOME_TEXT);
    setDraft(WELCOME_TEXT);
    setIsResetOpen(false);
  };

  return (
    <>
      <NoteEditor
        title={t("welcomeTitle")}
        autosaveHint={t("editorAutosaveOffWelcome")}
        actions={
          <>
            <IconActionButton
              label={t("welcomeReset")}
              variant="ghost"
              disabled={welcomeNote === WELCOME_TEXT && draft === WELCOME_TEXT}
              onClick={() => setIsResetOpen(true)}
            >
              <RotateCcwIcon />
            </IconActionButton>
            <SaveNoteButton isDirty={isDirty} onSave={save} />
          </>
        }
        saveError={null}
        value={draft}
        onChange={setDraft}
        onSave={save}
      />
      <ConfirmDialog
        open={isResetOpen}
        title={t("welcomeResetTitle")}
        description={t("welcomeResetDescription")}
        confirmLabel={t("welcomeReset")}
        cancelLabel={t("cancel")}
        onConfirm={reset}
        onCancel={() => setIsResetOpen(false)}
      />
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  );
}
