import { useTranslation } from "react-i18next";

import { notesApi } from "~/api/notes/notes";
import { TitledDialog } from "~/components/dialogs/titled-dialog";
import { toast } from "~/components/ui/toast";
import { noteQueryKeys } from "~/queries/notes/notes";
import { type Note, noteTitleFormSchema } from "~/schemas/notes/notes";

import { NameForm } from "./name-form";

type EditNoteTitleDialogProps = {
  note: Pick<Note, "id" | "title">;
  open: boolean;
  onClose: () => void;
};

export function EditNoteTitleDialog({
  note: { id, title },
  open,
  onClose,
}: EditNoteTitleDialogProps) {
  const { t } = useTranslation();

  return (
    <TitledDialog
      title={t("noteTitleTitle")}
      description={t("noteTitleDescription")}
      open={open}
      onClose={onClose}
    >
      <NameForm
        schema={noteTitleFormSchema}
        name={title}
        label={t("noteTitleLabel")}
        placeholder={t("noteTitlePlaceholder")}
        submitLabel={t("noteTitleSubmit")}
        saveName={(newTitle) => notesApi.update({ id, title: newTitle })}
        queryKey={noteQueryKeys.all()}
        onDone={() => {
          toast.add({ type: "success", title: t("noteTitleUpdated") });
          onClose();
        }}
      />
    </TitledDialog>
  );
}
