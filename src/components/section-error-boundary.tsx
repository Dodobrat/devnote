import { useTranslation } from "react-i18next";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import {
  CatchBoundary,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { AlertCircleIcon, RotateCcw } from "lucide-react";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { normalizeError } from "~/lib/normalize-error";

// Shows a failed load in place of its children only, so the rest of the route stays instead of the route error.
// Reset by its Try again button, a new `resetKey`, or the next visit (the section remounts and
// its query refetches).
export function SectionErrorBoundary({
  resetKey = 0,
  children,
}: React.PropsWithChildren<{ resetKey?: string | number }>) {
  return (
    <CatchBoundary getResetKey={() => resetKey} errorComponent={SectionError}>
      {children}
    </CatchBoundary>
  );
}

function SectionError({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  // Lets the failed suspense queries inside fetch again when the boundary renders its children.
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  return (
    // Room on the right for the full size button from `sm`; below that it goes under the text.
    <Alert
      variant="destructive"
      className="sm:has-data-[slot=alert-action]:pr-36"
    >
      <AlertCircleIcon />
      <AlertTitle>{t("error")}</AlertTitle>
      <AlertDescription>{normalizeError(error, t)}</AlertDescription>
      <AlertAction>
        <Button
          variant="outline"
          onClick={() => {
            queryErrorResetBoundary.reset();
            reset();
          }}
        >
          <RotateCcw data-icon="inline-start" />
          {t("errorTryAgain")}
        </Button>
      </AlertAction>
    </Alert>
  );
}
