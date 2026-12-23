import { useTranslation } from "react-i18next";

import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";
import { TRASH_DAYS } from "~/constants/trash";
import { useDeleteNotes } from "~/hooks/notes/use-delete-notes";
import type { Note } from "~/schemas/notes/notes";

import { AppearanceDialog } from "./appearance-dialog";
import { EditNoteTitleDialog } from "./edit-note-title-dialog";
import { LinkingNotes } from "./linking-notes";
import { LockNoteDialog } from "./lock-note-dialog";
import { MoveToFolderDialog } from "./move-to-folder-dialog";

export type NoteDialog = "title" | "appearance" | "move" | "lock" | "delete";

// The dialogs that the actions of a note open (`useNoteActions`).
export function NoteDialogs({
  note,
  openDialog,
  onClose,
}: {
  note: Note;
  openDialog: NoteDialog | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const deleteMutation = useDeleteNotes();

  return (
    <>
      <EditNoteTitleDialog
        note={note}
        open={openDialog === "title"}
        onClose={onClose}
      />
      <AppearanceDialog
        item={{ ...note, type: "note" }}
        name={note.title}
        open={openDialog === "appearance"}
        onClose={onClose}
      />
      <MoveToFolderDialog
        item={{ type: "note", id: note.id }}
        name={note.title}
        open={openDialog === "move"}
        onClose={onClose}
      />
      <LockNoteDialog
        noteId={note.id}
        open={openDialog === "lock"}
        onClose={onClose}
      />
      <ConfirmDialog
        open={openDialog === "delete"}
        title={t("noteDeleteTitle")}
        description={t("noteDeleteDescription", { days: TRASH_DAYS })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate([note.id])}
        onCancel={() => {
          onClose();
          deleteMutation.reset();
        }}
      >
        <LinkingNotes ids={[note.id]} />
      </ConfirmDialog>
    </>
  );
}
