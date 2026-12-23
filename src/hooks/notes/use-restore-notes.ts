import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { trashApi } from "~/api/notes/trash";
import { toast } from "~/components/ui/toast";
import { normalizeError } from "~/lib/errors";
import { noteQueryKeys } from "~/queries/notes/notes";
import { trashQueryKeys } from "~/queries/notes/trash";

export function useRestoreNotes() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: trashApi.restore,
    onSuccess: async (_, ids) => {
      toast.add({
        type: "success",
        title: t("notesRestored", { count: ids.length }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
        queryClient.invalidateQueries({ queryKey: trashQueryKeys.all() }),
      ]);
    },
    // A toast: the one with the undo is closed by then.
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("notesRestoreFailed"),
        description: normalizeError(error, t),
      }),
  });
}
