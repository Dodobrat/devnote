import { useTranslation } from "react-i18next";
import { useSetAtom } from "jotai";

import { foldersApi } from "~/api/notes/folders";
import { TitledDialog } from "~/components/dialogs/titled-dialog";
import { NameForm } from "~/components/notes/name-form";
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
    <TitledDialog
      title={t("foldersNew")}
      description={t("foldersNewDescription")}
      open={open}
      onClose={onClose}
    >
      <NameForm
        schema={folderNameFormSchema}
        name=""
        label={t("foldersName")}
        placeholder={t("foldersNamePlaceholder")}
        submitLabel={t("foldersCreate")}
        saveName={(name) => foldersApi.create({ name, parentId })}
        queryKey={folderQueryKeys.all()}
        onDone={() => {
          setFolderOpen({ id: parentId, isOpen: true });
          onClose();
        }}
      />
    </TitledDialog>
  );
}

export function RenameFolderDialog({
  folder: { id, name },
  open,
  onClose,
}: DialogProps & { folder: Pick<Folder, "id" | "name"> }) {
  const { t } = useTranslation();

  return (
    <TitledDialog
      title={t("foldersRenameTitle")}
      description={t("foldersRenameDescription")}
      open={open}
      onClose={onClose}
    >
      <NameForm
        schema={folderNameFormSchema}
        name={name}
        label={t("foldersName")}
        placeholder={t("foldersNamePlaceholder")}
        submitLabel={t("foldersRename")}
        saveName={(newName) => foldersApi.update({ id, name: newName })}
        queryKey={folderQueryKeys.all()}
        onDone={onClose}
      />
    </TitledDialog>
  );
}
