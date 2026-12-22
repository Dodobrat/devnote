import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";

import { TranslatedFieldError } from "../components/field-error";
import { useFieldContext } from "../contexts";

type TextFieldProps = {
  label: React.ReactNode;
} & React.ComponentProps<typeof Input>;

export function TextField({ label, ...rest }: TextFieldProps) {
  const field = useFieldContext<string>();
  const { isTouched, isValid } = field.state.meta;
  const isInvalid = isTouched && !isValid;

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        id={field.name}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={isInvalid}
        {...rest}
      />
      {isInvalid && <TranslatedFieldError errors={field.state.meta.errors} />}
    </Field>
  );
}
