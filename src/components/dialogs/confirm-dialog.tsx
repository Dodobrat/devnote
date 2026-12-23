import { PendingButton } from "~/components/buttons/pending-button";
import { MutationError } from "~/components/feedback/mutation-error";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  // For what loses nothing.
  confirmVariant?: React.ComponentProps<typeof PendingButton>["variant"];
  cancelLabel: string;
  pending?: boolean;
  pendingLabel?: string;
  error?: unknown;
  onConfirm: () => void;
  onCancel: () => void;
  // More about what is confirmed, under the description.
  children?: React.ReactNode;
};

// Escape and the cancel button both call `onCancel`; an alert dialog ignores backdrop clicks.
// `onConfirm` does not close it: the caller sets `open` false (or unmounts it).
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmVariant = "destructive",
  cancelLabel,
  pending,
  pendingLabel,
  error,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <MutationError error={error} />
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <PendingButton
            variant={confirmVariant}
            isPending={pending}
            pendingLabel={pendingLabel}
            onClick={onConfirm}
          >
            {confirmLabel}
          </PendingButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
