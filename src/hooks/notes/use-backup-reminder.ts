import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { subDays } from "date-fns";

import { toast } from "~/components/ui/toast";
import { BACKUP_REMINDER_DAYS } from "~/constants/backup";
import { notesQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import {
  backupRemindedAtAtom,
  jotaiStore,
  lastBackupAtAtom,
} from "~/store/atoms";

import { useBackup } from "./use-backup";

// Only with a change since the last backup. Someone who never made one is reminded once their first note is old enough.
const isBackupDue = (notes: readonly Note[]) => {
  const lastBackupAt = jotaiStore.get(lastBackupAtAtom);
  const lastAt = Math.max(lastBackupAt, jotaiStore.get(backupRemindedAtAtom));
  const dueDate = subDays(new Date(), BACKUP_REMINDER_DAYS).getTime();
  return (
    lastAt < dueDate &&
    notes.some(({ createdAt }) => createdAt.getTime() < dueDate) &&
    notes.some(
      ({ createdAt, updatedAt }) =>
        (updatedAt ?? createdAt).getTime() > lastBackupAt,
    )
  );
};

export function useBackupReminder() {
  const { t } = useTranslation();
  const { mutate: backUp } = useBackup();
  // Not suspense: nothing on the screen waits for it. Every change of the notes asks again, as the app can stay open for weeks.
  const { data: isDue = false } = useQuery({
    ...notesQueryOptions(),
    select: isBackupDue,
  });

  useEffect(() => {
    if (!isDue) return;
    jotaiStore.set(backupRemindedAtAtom, Date.now());
    const toastId = toast.add({
      type: "info",
      title: t("backupReminder"),
      description: t("backupReminderDescription"),
      timeout: 0,
      actionProps: {
        children: t("backupButton"),
        onClick: () => {
          toast.close(toastId);
          backUp();
        },
      },
    });
  }, [isDue, backUp, t]);
}
