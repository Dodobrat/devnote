import { ignoreShownSubmitError } from "../config";
import { useFormContext } from "../contexts";

// The `<form>` element of the form it is in (`form.AppForm`): a submit runs `onSubmit`, if given, then submits the form.
// The submit stops here: React bubbles it through portals, so a form in a dialog would also submit the form the dialog
// is rendered in. `noValidate` by default: the zod schema validates and the fields show its errors, not the browser's bubbles.
export function Form({ onSubmit, ...props }: React.ComponentProps<"form">) {
  const form = useFormContext();

  return (
    <form
      noValidate
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit?.(event);
        form.handleSubmit().catch(ignoreShownSubmitError);
      }}
    />
  );
}
