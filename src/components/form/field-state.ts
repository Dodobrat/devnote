import type { AnyFieldApi } from "@tanstack/react-form";

// After a failed submit an input mounted later (e.g. the inputs of a just-picked field kind) is untouched, but its
// error shows like the rest.
export const isFieldInvalid = ({ state: { meta }, form }: AnyFieldApi) =>
  (meta.isTouched || form.state.submissionAttempts > 0) && !meta.isValid;
