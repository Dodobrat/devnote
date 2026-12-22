import { MutationError } from "~/components/mutation-error";
import { PendingButton } from "~/components/pending-button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import type { Button } from "~/components/ui/button";

type ConfirmDialogProps = React.PropsWithChildren<{
  open?: boolean;
  title: string;
  description: string;
  body?: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  confirmVariant?: React.ComponentProps<typeof Button>["variant"];
  pending?: boolean;
  pendingLabel?: string;
  error?: unknown;
  // Where the focus goes once closed, when what opened it is gone by then.
  finalFocus?: React.ComponentProps<typeof AlertDialogContent>["finalFocus"];
  onConfirm: () => void;
  onCancel?: () => void;
}>;

// Controlled with `open`, or opened by an `AlertDialogTrigger` passed as `children`.
// Escape and the cancel button both call `onCancel`; an alert dialog ignores backdrop clicks.
// `onConfirm` does not close it: the caller sets `open` false (or unmounts it). `body` shows below the description.
export function ConfirmDialog({
  open,
  title,
  description,
  body,
  confirmLabel,
  cancelLabel,
  confirmVariant = "destructive",
  pending,
  pendingLabel,
  error,
  finalFocus,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel?.()}>
      {children}
      <AlertDialogContent finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {body}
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
