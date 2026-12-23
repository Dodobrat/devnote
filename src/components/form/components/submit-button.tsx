import { PendingButton } from "~/components/buttons/pending-button";

import { useFormContext } from "../contexts";

// Pending while the form submits.
export function SubmitButton(
  props: Omit<
    React.ComponentProps<typeof PendingButton>,
    "type" | "isPending" | "disabled"
  >,
) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(s) => [s.isSubmitting, s.isDefaultValue]}>
      {([isSubmitting, isDefaultValue]) => (
        <PendingButton
          {...props}
          type="submit"
          isPending={isSubmitting}
          disabled={isDefaultValue}
        />
      )}
    </form.Subscribe>
  );
}
