import { useTranslation } from "react-i18next";
import { AlertCircleIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { normalizeError } from "~/lib/normalize-error";

// The one look of a failed request: icon, title and its message. Renders nothing without an error.
export function QueryError({
  error,
  title,
  ...props
}: Omit<React.ComponentProps<typeof Alert>, "variant" | "title"> & {
  error: unknown;
  title?: string;
}) {
  const { t } = useTranslation();

  if (!error) return null;

  return (
    <Alert variant="destructive" {...props}>
      <AlertCircleIcon />
      <AlertTitle>{title ?? t("error")}</AlertTitle>
      <AlertDescription>{normalizeError(error, t)}</AlertDescription>
    </Alert>
  );
}
