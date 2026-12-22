import { useTranslation } from "react-i18next";
import { Loader2Icon } from "lucide-react";

import { Button } from "~/components/ui/button";

export type PendingButtonProps = React.ComponentProps<typeof Button> & {
  isPending?: boolean;
  /** Replaces the content while pending; `t("saving")` by default. */
  pendingLabel?: string;
};

/** A button that sends a request: while pending it is disabled and says so with a spinner and `pendingLabel`, so it does not look like one that is only disabled. */
export function PendingButton({
  isPending = false,
  pendingLabel,
  disabled,
  children,
  ...props
}: PendingButtonProps) {
  const { t } = useTranslation();

  return (
    <Button {...props} disabled={disabled || isPending} aria-busy={isPending}>
      {isPending ? (
        <>
          <Loader2Icon
            data-icon="inline-start"
            aria-hidden
            className="animate-spin motion-reduce:animate-none"
          />
          {pendingLabel ?? t("saving")}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
