import {
  formOptions,
  type RejectPromiseValidator,
  revalidateLogic,
} from "@tanstack/react-form";
import type { ZodType } from "zod";

export function createDefaultFormValidation<T extends ZodType>(zodSchema: T) {
  return formOptions({
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      // TODO: as casting might be removed in the future, migrating from Tanstack-form 1.29.1 -> 1.32.0 introduced the need for this
      onDynamic: zodSchema as RejectPromiseValidator<T>,
    },
  });
}

// For `handleSubmit().catch()`: it rethrows what `onSubmit` rejected with, a mutation's error, which the form already
// shows in its alert. Uncaught, every failed save would be an unhandled rejection.
export function ignoreShownSubmitError() {}
