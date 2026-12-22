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
// Reset by its Try again button or the next visit (the section remounts and its query refetches).
export function SectionErrorBoundary({ children }: React.PropsWithChildren) {
  return (
    <CatchBoundary getResetKey={() => 0} errorComponent={SectionError}>
      {children}
    </CatchBoundary>
  );
}

function SectionError({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  // Lets the failed suspense queries inside fetch again when the boundary renders its children.
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  return (
    <div className="@container">
      {/* Room on the right for the full size button when there is space; in the sidebar it goes under the text. */}
      <Alert
        variant="destructive"
        className="has-data-[slot=alert-action]:pr-4 @xs:has-data-[slot=alert-action]:pr-36"
      >
        <AlertCircleIcon />
        <AlertTitle>{t("error")}</AlertTitle>
        <AlertDescription>{normalizeError(error, t)}</AlertDescription>
        <AlertAction className="static col-start-2 mt-1.5 @xs:absolute @xs:mt-0">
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
    </div>
  );
}
