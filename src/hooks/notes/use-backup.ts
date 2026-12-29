import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { useSetAtom } from "jotai";

import { toast } from "~/components/ui/toast";
import { downloadFile } from "~/lib/download-file";
import { normalizeError } from "~/lib/errors";
import { toActivityDate } from "~/lib/notes/activity-day";
import { createBackup } from "~/lib/notes/backup";
import { lastBackupAtAtom } from "~/store/atoms";

// Downloads a file with everything in it.
export function useBackup() {
  const { t } = useTranslation();
  const setLastBackupAt = useSetAtom(lastBackupAtAtom);

  return useMutation({
    mutationFn: createBackup,
    onSuccess: (blob) => {
      const now = new Date();
      downloadFile({ blob, name: `devnote-backup-${toActivityDate(now)}.zip` });
      setLastBackupAt(now.getTime());
      toast.add({ type: "success", title: t("backupCreated") });
    },
    // A toast: the command palette or the reminder it was started from is closed by then.
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("backupFailed"),
        description: normalizeError(error, t),
      }),
  });
}
