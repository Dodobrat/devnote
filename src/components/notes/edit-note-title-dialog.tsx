import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { notesApi } from "~/api/notes/notes";
import { DialogBody } from "~/components/dialogs/dialog-body";
import { MutationError } from "~/components/feedback/mutation-error";
import { createDefaultFormValidation } from "~/components/form/config";
import { useAppForm } from "~/components/form/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { toast } from "~/components/ui/toast";
import { noteQueryKeys } from "~/queries/notes/notes";
import { type Note, noteTitleFormSchema } from "~/schemas/notes/notes";

type EditNoteTitleDialogProps = {
  note: Pick<Note, "id" | "title">;
  open: boolean;
  onClose: () => void;
};

export function EditNoteTitleDialog({
  note,
  open,
  onClose,
}: EditNoteTitleDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("noteTitleTitle")}</DialogTitle>
          <DialogDescription>{t("noteTitleDescription")}</DialogDescription>
        </DialogHeader>
        <NoteTitleForm note={note} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function NoteTitleForm({
  note,
  onDone,
}: {
  note: Pick<Note, "id" | "title">;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: notesApi.update,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({ type: "success", title: t("noteTitleUpdated") });
      onDone();
    },
  });

  const form = useAppForm({
    ...createDefaultFormValidation(noteTitleFormSchema),
    defaultValues: { title: note.title },
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync({ id: note.id, title: value.title });
    },
  });

  return (
    <form.AppForm>
      <form.Form className="contents">
        <DialogBody className="flex flex-col gap-4">
          <form.AppField name="title">
            {(field) => (
              <field.TextField
                label={t("noteTitleLabel")}
                placeholder={t("noteTitlePlaceholder")}
              />
            )}
          </form.AppField>
          <MutationError error={updateMutation.error} />
        </DialogBody>
        <DialogFooter>
          <form.SubmitButton>{t("noteTitleSubmit")}</form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  );
}
