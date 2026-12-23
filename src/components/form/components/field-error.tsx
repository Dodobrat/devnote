import { useTranslation } from "react-i18next";
import type { ParseKeysWithoutVariables } from "i18next";

import { FieldError } from "~/components/ui/field";
import { en } from "~/locales/resources/en";

type TranslatedError = { message?: string; params?: Record<string, unknown> };
type FieldErrorProps = Omit<
  React.ComponentProps<typeof FieldError>,
  "errors"
> & { errors?: (TranslatedError | undefined)[] };

// Back-end text and anything else that is not a translation key is shown as it is. A key comes with its variables in
// `params` (zod issues, form rules), so `t()` cannot check the pair: it takes the key as one without variables.
const isTranslationKey = (
  message: string,
): message is ParseKeysWithoutVariables => message in en;

export function TranslatedFieldError({ errors, ...props }: FieldErrorProps) {
  const { t } = useTranslation();

  return (
    <FieldError
      errors={errors?.map(
        (error) =>
          error && {
            ...error,
            message:
              error.message && isTranslationKey(error.message)
                ? t(error.message, error.params ?? {})
                : error.message,
          },
      )}
      {...props}
    />
  );
}
