import { useTranslation } from "react-i18next";
import { useBlocker } from "@tanstack/react-router";

import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";

type UnsavedChangesGuardProps = {
  isDirty: boolean;
  // With autosave there is nothing to ask: the text is saved first, and only a save that fails holds the user back.
  saveBeforeLeaving?: () => Promise<unknown>;
};

// Another template replaces the text of a new note, on the same page.
const getTemplateId = ({ search }: { search: object }) =>
  "templateId" in search ? search.templateId : undefined;

export function UnsavedChangesGuard({
  isDirty,
  saveBeforeLeaving,
}: UnsavedChangesGuardProps) {
  const { t } = useTranslation();

  const blocker = useBlocker({
    shouldBlockFn: async ({ current, next }) => {
      if (
        current.pathname === next.pathname &&
        getTemplateId(current) === getTemplateId(next)
      )
        return false;
      if (!saveBeforeLeaving) return true;
      try {
        await saveBeforeLeaving();
        return false;
      } catch {
        return true;
      }
    },
    withResolver: true,
    disabled: !isDirty,
    enableBeforeUnload: isDirty,
  });

  return (
    <ConfirmDialog
      open={blocker.status === "blocked"}
      title={t("editorUnsavedTitle")}
      description={t("editorUnsavedDescription")}
      confirmLabel={t("discard")}
      cancelLabel={t("editorKeepEditing")}
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}
