import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";

import { TranslatedFieldError } from "../components/field-error";
import { useFieldContext } from "../contexts";
import { isFieldInvalid } from "../field-state";

type TextFieldProps = {
  label: React.ReactNode;
  description?: React.ReactNode;
} & React.ComponentProps<typeof Input>;

export function TextField({ label, description, ...rest }: TextFieldProps) {
  const field = useFieldContext<string>();
  const isInvalid = isFieldInvalid(field);

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <FieldContent>
        <Input
          id={field.name}
          name={field.name}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={isInvalid}
          {...rest}
        />
        {description && <FieldDescription>{description}</FieldDescription>}
      </FieldContent>
      {isInvalid && <TranslatedFieldError errors={field.state.meta.errors} />}
    </Field>
  );
}
