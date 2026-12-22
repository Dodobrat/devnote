import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useAtom } from "jotai";

import { notesApi } from "~/api/notes/notes";
import { toast } from "~/components/ui/toast";
import { noteQueryKeys } from "~/queries/notes/notes";
import { lastOpenedNoteAtom } from "~/store/atoms";

// Deletes the notes and leaves the page of one of them, if it is open, without asking about its unsaved text.
export function useDeleteNotes({ onDeleted }: { onDeleted?: () => void } = {}) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [lastOpenedNoteId, setLastOpenedNoteId] = useAtom(lastOpenedNoteAtom);

  return useMutation({
    mutationFn: notesApi.delete,
    onSuccess: async (_, ids) => {
      const isOpen = ids.some((noteId) =>
        router.matchRoute({ to: "/note/$noteId", params: { noteId } }),
      );
      if (isOpen)
        await router.navigate({ to: "/note/new", ignoreBlocker: true });
      if (ids.includes(lastOpenedNoteId)) setLastOpenedNoteId("");
      for (const id of ids)
        queryClient.removeQueries({ queryKey: noteQueryKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({
        type: "success",
        title: t("notesDeleted", { count: ids.length }),
      });
      onDeleted?.();
    },
  });
}
