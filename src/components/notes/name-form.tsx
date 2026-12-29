import {
  type QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { DialogBody } from "~/components/dialogs/dialog-body";
import { MutationError } from "~/components/feedback/mutation-error";
import { createDefaultFormValidation } from "~/components/form/config";
import { useAppForm } from "~/components/form/utils";
import { DialogFooter } from "~/components/ui/dialog";
import type { folderNameFormSchema } from "~/schemas/notes/folders";
import type { noteTitleFormSchema } from "~/schemas/notes/notes";

// The name of a note or a folder, in a dialog.
export function NameForm({
  schema,
  name,
  label,
  placeholder,
  submitLabel,
  saveName,
  queryKey,
  onDone,
}: {
  schema: typeof folderNameFormSchema | typeof noteTitleFormSchema;
  name: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  saveName: (name: string) => Promise<unknown>;
  // What shows the name, and is read again once it is saved.
  queryKey: QueryKey;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: saveName,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      onDone();
    },
  });
  const form = useAppForm({
    ...createDefaultFormValidation(schema),
    defaultValues: { name },
    onSubmit: ({ value }) => saveMutation.mutateAsync(value.name),
  });

  return (
    <form.AppForm>
      <form.Form className="contents">
        <DialogBody className="flex flex-col gap-4">
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label={label}
                placeholder={placeholder}
                autoComplete="off"
              />
            )}
          </form.AppField>
          <MutationError error={saveMutation.error} />
        </DialogBody>
        <DialogFooter>
          <form.SubmitButton>{submitLabel}</form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  );
}
