import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";
import { toast } from "~/components/ui/toast";
import { lockNote } from "~/lib/notes/note-lock";
import { noteQueryKeys } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

// Before every lock, as it is easy to forget: what it is for, and that it is no encryption.
export function LockNoteDialog({
  noteId,
  open,
  onClose,
}: {
  noteId: Note["id"];
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const lockMutation = useMutation({
    mutationFn: lockNote,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({ type: "success", title: t("noteLockAdded") });
      onClose();
    },
  });

  return (
    <ConfirmDialog
      open={open}
      title={t("noteLockTitle")}
      description={t("noteLockDescription")}
      confirmLabel={t("noteLockConfirm")}
      confirmVariant="default"
      cancelLabel={t("cancel")}
      pending={lockMutation.isPending}
      pendingLabel={t("noteLocking")}
      error={lockMutation.error}
      onConfirm={() => lockMutation.mutate(noteId)}
      onCancel={() => {
        onClose();
        lockMutation.reset();
      }}
    >
      <ul className="grid list-disc gap-2 ps-5 text-sm text-pretty text-muted-foreground">
        <li>{t("noteLockNotEncrypted")}</li>
        <li>{t("noteLockVisible")}</li>
        <li>{t("noteLockPasskey")}</li>
      </ul>
    </ConfirmDialog>
  );
}
