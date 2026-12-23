import { useTranslation } from "react-i18next";
import {
  useMutation,
  useMutationState,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { format } from "date-fns";
import { TriangleAlertIcon } from "lucide-react";

import { MutationError } from "~/components/feedback/mutation-error";
import { QueryError } from "~/components/feedback/query-error";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldTitle,
} from "~/components/ui/field";
import {
  MIRROR_MUTATION_KEY,
  useMirrorAccess,
} from "~/hooks/notes/use-mirror-notes";
import { connectMirror, disconnectMirror } from "~/lib/notes/mirror-notes";
import {
  mirrorQueryKeys,
  mirrorStatusQueryOptions,
} from "~/queries/notes/mirror";

// The user closed the browser's own dialog without picking a folder.
const CANCELED_ERROR = "AbortError";

// Experimental until it was used with real folders on more than one system.
export function MirrorTitle() {
  const { t } = useTranslation();

  return (
    <FieldTitle className="flex-wrap">
      {t("mirrorTitle")}
      {/* Amber with dark text reads as a warning in the light and the dark theme. */}
      <Badge className="bg-amber-400 text-amber-950">
        <TriangleAlertIcon data-icon="inline-start" />
        {t("mirrorExperimental")}
      </Badge>
    </FieldTitle>
  );
}

export function MirrorSetting() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: mirror } = useSuspenseQuery(mirrorStatusQueryOptions());
  const lastCopy = useMutationState({
    filters: { mutationKey: MIRROR_MUTATION_KEY },
    select: ({ state }) => state,
  }).at(-1);

  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: mirrorQueryKeys.all() });
  const connectMutation = useMutation({ mutationFn: connectMirror, onSuccess });
  const disconnectMutation = useMutation({
    mutationFn: disconnectMirror,
    onSuccess,
  });
  const accessMutation = useMirrorAccess();
  const isCanceled =
    connectMutation.error instanceof DOMException &&
    connectMutation.error.name === CANCELED_ERROR;

  const getDescription = () => {
    if (!mirror) return t("mirrorDescription");
    if (!mirror.hasAccess) return t("mirrorNeedsAccess");
    return t("mirrorOn", { name: mirror.name });
  };

  return (
    <div className="grid gap-4 p-4">
      <Field
        orientation="horizontal"
        className="has-[>[data-slot=field-content]]:items-center"
      >
        <FieldContent>
          <MirrorTitle />
          <FieldDescription>{getDescription()}</FieldDescription>
          {mirror?.hasAccess && lastCopy?.status === "success" && (
            <FieldDescription>
              {t("mirrorLastCopy", {
                time: format(lastCopy.submittedAt, "HH:mm:ss"),
              })}
            </FieldDescription>
          )}
        </FieldContent>
        {mirror && !mirror.hasAccess && (
          <Button onClick={() => accessMutation.mutate()}>
            {t("mirrorAllow")}
          </Button>
        )}
        {mirror ? (
          <Button variant="outline" onClick={() => disconnectMutation.mutate()}>
            {t("mirrorDisconnect")}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => connectMutation.mutate()}>
            {t("mirrorConnect")}
          </Button>
        )}
      </Field>
      <MutationError
        error={
          (isCanceled ? null : connectMutation.error) ??
          disconnectMutation.error ??
          accessMutation.error
        }
      />
      {mirror && (
        <QueryError error={lastCopy?.error} title={t("mirrorFailed")} />
      )}
    </div>
  );
}
