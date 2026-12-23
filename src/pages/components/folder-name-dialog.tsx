import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSetAtom } from "jotai";

import { foldersApi } from "~/api/notes/folders";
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
import { folderQueryKeys } from "~/queries/notes/folders";
import { type Folder, folderNameFormSchema } from "~/schemas/notes/folders";
import { setFolderOpenAtom } from "~/store/atoms";

type DialogProps = { open: boolean; onClose: () => void };

export function NewFolderDialog({
  parentId,
  open,
  onClose,
}: DialogProps & Pick<Folder, "parentId">) {
  const { t } = useTranslation();
  const setFolderOpen = useSetAtom(setFolderOpenAtom);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("foldersNew")}</DialogTitle>
          <DialogDescription>{t("foldersNewDescription")}</DialogDescription>
        </DialogHeader>
        <FolderNameForm
          name=""
          submitLabel={t("foldersCreate")}
          saveName={(name) => foldersApi.create({ name, parentId })}
          onDone={() => {
            setFolderOpen({ id: parentId, isOpen: true });
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function RenameFolderDialog({
  folder: { id, name },
  open,
  onClose,
}: DialogProps & { folder: Pick<Folder, "id" | "name"> }) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("foldersRenameTitle")}</DialogTitle>
          <DialogDescription>{t("foldersRenameDescription")}</DialogDescription>
        </DialogHeader>
        <FolderNameForm
          name={name}
          submitLabel={t("foldersRename")}
          saveName={(newName) => foldersApi.update({ id, name: newName })}
          onDone={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

function FolderNameForm({
  name,
  submitLabel,
  saveName,
  onDone,
}: {
  name: string;
  submitLabel: string;
  saveName: (name: string) => Promise<unknown>;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: saveName,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: folderQueryKeys.all() });
      onDone();
    },
  });

  const form = useAppForm({
    ...createDefaultFormValidation(folderNameFormSchema),
    defaultValues: { name },
    onSubmit: ({ value }) => saveMutation.mutateAsync(value.name),
  });

  return (
    <form.AppForm>
      <form.Form className="contents">
        <DialogBody className="flex flex-col gap-4">
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label={t("foldersName")}
                placeholder={t("foldersNamePlaceholder")}
                autoComplete="off"
              />
            )}
          </form.AppField>
          <MutationError error={saveMutation.error} />
        </DialogBody>
        <DialogFooter>
          <form.SubmitButton>{submitLabel}</form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  );
}
