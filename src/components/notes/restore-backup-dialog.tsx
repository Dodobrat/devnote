import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import { backupApi } from "~/api/notes/backup";
import { PendingButton } from "~/components/buttons/pending-button";
import { DialogBody } from "~/components/dialogs/dialog-body";
import { TitledDialog } from "~/components/dialogs/titled-dialog";
import { MutationError } from "~/components/feedback/mutation-error";
import { DialogFooter } from "~/components/ui/dialog";
import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { toast } from "~/components/ui/toast";
import { type Backup, readBackup } from "~/lib/notes/backup";

type RestoreBackupDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function RestoreBackupDialog({
  open,
  onClose,
}: RestoreBackupDialogProps) {
  const { t } = useTranslation();

  return (
    <TitledDialog
      title={t("backupRestoreTitle")}
      description={t("backupRestoreDescription")}
      open={open}
      onClose={onClose}
    >
      <RestoreBackupForm onDone={onClose} />
    </TitledDialog>
  );
}

const FILE_INPUT_ID = "restore-backup-file";

function RestoreBackupForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const readMutation = useMutation({ mutationFn: readBackup });
  const backup = readMutation.data;

  const restoreMutation = useMutation({
    mutationFn: backupApi.restore,
    onSuccess: (count) => {
      // All of them: a backup has something of everything that is stored.
      void queryClient.invalidateQueries();
      toast.add({
        type: "success",
        title:
          count > 0 ? t("backupRestored", { count }) : t("backupRestoredNone"),
      });
      onDone();
    },
  });

  return (
    <>
      <DialogBody className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor={FILE_INPUT_ID}>
            {t("backupRestoreFile")}
          </FieldLabel>
          <Input
            id={FILE_INPUT_ID}
            type="file"
            accept=".zip"
            onChange={({ target: { files } }) => {
              restoreMutation.reset();
              const file = files?.[0];
              if (file) readMutation.mutate(file);
              else readMutation.reset();
            }}
          />
        </Field>
        <MutationError
          error={readMutation.error}
          title={t("backupRestoreReadFailed")}
        />
        <MutationError error={restoreMutation.error} />
        {backup && <BackupContents backup={backup} />}
      </DialogBody>
      <DialogFooter>
        <PendingButton
          disabled={!backup}
          isPending={restoreMutation.isPending}
          pendingLabel={t("backupRestoring")}
          onClick={() => backup && restoreMutation.mutate(backup)}
        >
          {t("backupRestore")}
        </PendingButton>
      </DialogFooter>
    </>
  );
}

function BackupContents({
  backup: { createdAt, notes, folders, images },
}: {
  backup: Backup;
}) {
  const { t } = useTranslation();

  return (
    <div role="status" className="grid gap-1 rounded-lg border p-3 text-sm">
      <p className="font-medium">
        {t("backupRestoreFrom", {
          date: format(createdAt, "dd MMM yyyy, HH:mm"),
        })}
      </p>
      <ul className="flex flex-wrap gap-x-4 text-muted-foreground">
        <li>{t("backupRestoreNotes", { count: notes.length })}</li>
        <li>{t("backupRestoreFolders", { count: folders.length })}</li>
        <li>{t("backupRestoreImages", { count: images.length })}</li>
      </ul>
    </div>
  );
}
