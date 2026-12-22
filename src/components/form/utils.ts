import { createFormHook } from "@tanstack/react-form";

import { Form } from "./components/form";
import { SubmitButton } from "./components/submit-button";
import { fieldContext, formContext } from "./contexts";
import { TextField } from "./fields/text-field";

export const { useAppForm } = createFormHook({
  fieldComponents: { TextField },
  formComponents: { Form, SubmitButton },
  fieldContext,
  formContext,
});
