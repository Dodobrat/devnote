import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  matchMutation,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "~/components/ui/toast";
import { MIRROR_DEBOUNCE_MS } from "~/constants/query";
import { normalizeError } from "~/lib/errors";
import {
  canMirrorNotes,
  mirrorNotes,
  requestMirrorAccess,
} from "~/lib/notes/mirror-notes";
import { mirrorQueryKeys } from "~/queries/notes/mirror";

export const MIRROR_MUTATION_KEY = [...mirrorQueryKeys.all(), "write"];

// One toast for both of its messages: the newer replaces the older.
const TOAST_ID = "mirror";

export function useMirrorAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: requestMirrorAccess,
    // Also when it is asked for in the settings.
    onMutate: () => toast.close(TOAST_ID),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: mirrorQueryKeys.all() }),
  });
}

// Copies the notes to the folder on disk, if the user picked one: when the app starts, and after every mutation, as each
// change of a note or a folder is one.
export function useMirrorNotes() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { mutate: requestAccess } = useMirrorAccess();
  const hasAskedForAccess = useRef(false);

  const { mutate: startMirroring } = useMutation({
    mutationKey: MIRROR_MUTATION_KEY,
    mutationFn: mirrorNotes,
    onSuccess: ({ needsAccess }) => {
      if (!needsAccess || hasAskedForAccess.current) return;
      hasAskedForAccess.current = true;
      toast.add({
        id: TOAST_ID,
        type: "warning",
        title: t("mirrorPaused"),
        description: t("mirrorNeedsAccess"),
        timeout: 0,
        actionProps: {
          children: t("mirrorAllow"),
          onClick: () => requestAccess(),
        },
      });
    },
    onError: (error) =>
      toast.add({
        id: TOAST_ID,
        type: "error",
        title: t("mirrorFailed"),
        description: normalizeError(error, t),
      }),
  });

  useEffect(() => {
    if (!canMirrorNotes()) return;
    startMirroring();
    let timeout: ReturnType<typeof setTimeout>;
    const unsubscribe = queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      if (matchMutation({ mutationKey: MIRROR_MUTATION_KEY }, event.mutation))
        return;
      clearTimeout(timeout);
      timeout = setTimeout(startMirroring, MIRROR_DEBOUNCE_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, [queryClient, startMirroring]);
}
