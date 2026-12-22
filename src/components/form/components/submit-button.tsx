import {
  PendingButton,
  type PendingButtonProps,
} from "~/components/pending-button";

import { useFormContext } from "../contexts";

type SubmitButtonProps = PendingButtonProps & {
  allowUnchanged?: boolean;
};

// Pending while the form submits, and while `isPending` (for work that goes on after the submit).
export function SubmitButton({
  allowUnchanged,
  isPending,
  disabled,
  ...props
}: SubmitButtonProps) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(s) => [s.isSubmitting, s.isDefaultValue]}>
      {([isSubmitting, isDefaultValue]) => (
        <PendingButton
          type="submit"
          {...props}
          isPending={isSubmitting || isPending}
          disabled={(isDefaultValue && !allowUnchanged) || disabled}
        />
      )}
    </form.Subscribe>
  );
}
