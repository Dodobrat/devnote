import { useTranslation } from "react-i18next";

import { ConfirmDialog } from "./confirm-dialog";

type ConfirmDialogProps = React.ComponentProps<typeof ConfirmDialog>;

// A `ConfirmDialog` for a mutation: shows that it runs and why it failed, and forgets the error when canceled.
export function ConfirmMutationDialog({
  mutation,
  onCancel,
  ...props
}: Omit<ConfirmDialogProps, "cancelLabel" | "pending" | "error"> & {
  mutation: { isPending: boolean; error: unknown; reset: () => void };
}) {
  const { t } = useTranslation();

  return (
    <ConfirmDialog
      {...props}
      cancelLabel={t("cancel")}
      pending={mutation.isPending}
      error={mutation.error}
      onCancel={() => {
        onCancel();
        mutation.reset();
      }}
    />
  );
}
