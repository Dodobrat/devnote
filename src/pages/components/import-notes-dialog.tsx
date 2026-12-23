import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { StickyNoteIcon, XIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { PendingButton } from "~/components/buttons/pending-button";
import { DialogBody } from "~/components/dialogs/dialog-body";
import { MutationError } from "~/components/feedback/mutation-error";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { toast } from "~/components/ui/toast";
import {
  addImportedNotes,
  type ImportedNote,
  importNotes,
  readNoteFiles,
} from "~/lib/notes/import-notes";
import { noteQueryKeys } from "~/queries/notes/notes";

type ImportNotesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ImportNotesDialog({
  open,
  onOpenChange,
}: ImportNotesDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("notesImportTitle")}</DialogTitle>
          <DialogDescription>{t("notesImportDescription")}</DialogDescription>
        </DialogHeader>
        <ImportNotesForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

const FILES_INPUT_ID = "import-notes-files";

function ImportNotesForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<readonly ImportedNote[]>([]);
  const [duplicates, setDuplicates] = useState<readonly string[]>([]);

  const readMutation = useMutation({
    mutationFn: readNoteFiles,
    onSuccess: (added) => {
      const result = addImportedNotes({ current: notes, added });
      setNotes(result.notes);
      setDuplicates(result.duplicates);
    },
  });

  const importMutation = useMutation({
    mutationFn: importNotes,
    onSuccess: ({ createdCount, failedNotes }) => {
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      if (createdCount > 0)
        toast.add({
          type: "success",
          title: t("notesImported", { count: createdCount }),
        });
      if (failedNotes.length === 0) return onDone();
      // Those that failed stay in the list, to be tried again.
      setNotes(failedNotes);
    },
  });
  const failedCount = importMutation.data?.failedNotes.length ?? 0;

  return (
    <>
      <DialogBody className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor={FILES_INPUT_ID}>
            {t("notesImportFiles")}
          </FieldLabel>
          <Input
            id={FILES_INPUT_ID}
            type="file"
            accept=".md,.zip"
            multiple
            onChange={(event) => {
              readMutation.mutate([...(event.target.files ?? [])]);
              // Lets the same file be picked again after it was removed from the list.
              event.target.value = "";
            }}
          />
          {duplicates.length > 0 && (
            <FieldError
              errors={duplicates.map((name) => ({
                message: t("notesImportDuplicate", { name }),
              }))}
            />
          )}
        </Field>
        <MutationError
          error={readMutation.error}
          title={t("notesImportReadFailed")}
        />
        <MutationError
          error={
            importMutation.error ??
            (failedCount > 0 && t("notesImportFailed", { count: failedCount }))
          }
        />
        {notes.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {notes.map(({ fileName }) => (
              <li key={fileName} className="flex items-center gap-2 p-2">
                <StickyNoteIcon aria-hidden className="size-4 shrink-0" />
                <span className="grow break-all">{fileName}</span>
                <IconActionButton
                  label={t("notesImportRemove", { name: fileName })}
                  variant="ghost"
                  onClick={() =>
                    setNotes(notes.filter((note) => note.fileName !== fileName))
                  }
                >
                  <XIcon />
                </IconActionButton>
              </li>
            ))}
          </ul>
        )}
      </DialogBody>
      <DialogFooter>
        <PendingButton
          disabled={notes.length === 0}
          isPending={importMutation.isPending}
          pendingLabel={t("notesImporting")}
          onClick={() => importMutation.mutate(notes)}
        >
          {t("notesImport")}
        </PendingButton>
      </DialogFooter>
    </>
  );
}
