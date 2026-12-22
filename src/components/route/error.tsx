import { useTranslation } from "react-i18next";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { RotateCcwIcon } from "lucide-react";

import { ButtonLink } from "~/components/button-link";
import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";
import { normalizeError } from "~/lib/normalize-error";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  // Lets the failed suspense queries fetch again when the route renders again.
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>
          <h1>{t("error")}</h1>
        </EmptyTitle>
        <EmptyDescription>{normalizeError(error, t)}</EmptyDescription>
      </EmptyHeader>
      <div className="flex gap-2">
        <Button
          onClick={() => {
            queryErrorResetBoundary.reset();
            reset();
            void router.invalidate();
          }}
        >
          <RotateCcwIcon />
          {t("errorTryAgain")}
        </Button>
        <ButtonLink variant="ghost" to="/note/new">
          {t("navNewNote")}
        </ButtonLink>
      </div>
    </Empty>
  );
}
