import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { notesApi } from "~/api/notes/notes";
import { toast } from "~/components/ui/toast";
import { noteQueryKeys } from "~/queries/notes/notes";
import { trashQueryKeys } from "~/queries/notes/trash";
import {
  jotaiStore,
  lastOpenedNoteAtom,
  notesSelectionAtom,
} from "~/store/atoms";

import { useRestoreNotes } from "./use-restore-notes";

// Moves the notes to the trash and leaves the page of one of them, if it is open, without asking about its unsaved text.
export function useDeleteNotes({ onDeleted }: { onDeleted?: () => void } = {}) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const restoreMutation = useRestoreNotes();

  return useMutation({
    mutationFn: notesApi.delete,
    onSuccess: async (_, ids) => {
      const isOpen = ids.some((noteId) =>
        router.matchRoute({ to: "/note/$noteId", params: { noteId } }),
      );
      if (isOpen)
        await router.navigate({ to: "/note/new", ignoreBlocker: true });
      // From the store: every note of the sidebar has this hook, and would render again whenever another note opens.
      if (ids.includes(jotaiStore.get(lastOpenedNoteAtom)))
        jotaiStore.set(lastOpenedNoteAtom, "");
      // A note picked for a bulk action can also be deleted from its own menu.
      jotaiStore.set(
        notesSelectionAtom,
        (selection) =>
          selection && {
            ...selection,
            ids: selection.ids.difference(new Set(ids)),
          },
      );
      for (const id of ids)
        queryClient.removeQueries({ queryKey: noteQueryKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      void queryClient.invalidateQueries({ queryKey: trashQueryKeys.all() });
      const toastId = toast.add({
        type: "success",
        title: t("notesDeleted", { count: ids.length }),
        actionProps: {
          children: t("notesDeleteUndo"),
          onClick: () => {
            toast.close(toastId);
            restoreMutation.mutate(ids);
          },
        },
      });
      onDeleted?.();
    },
  });
}
