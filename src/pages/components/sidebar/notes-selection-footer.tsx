import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import {
  FileUpIcon,
  ListChecksIcon,
  ListXIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { PendingButton } from "~/components/buttons/pending-button";
import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";
import { MutationError } from "~/components/feedback/mutation-error";
import { LinkingNotes } from "~/components/notes/linking-notes";
import { Button } from "~/components/ui/button";
import { SidebarFooter } from "~/components/ui/sidebar";
import { TRASH_DAYS } from "~/constants/trash";
import { useDeleteNotes } from "~/hooks/notes/use-delete-notes";
import { downloadFile } from "~/lib/download-file";
import { exportNotes } from "~/lib/notes/export-notes";
import { notesQueryOptions } from "~/queries/notes/notes";
import { type NotesSelection, notesSelectionAtom } from "~/store/atoms";

const ARCHIVE_NAME = "notes.zip";

// What the picked notes are picked for, and the button that does it.
export function NotesSelectionFooter({
  selection: { action, ids },
}: {
  selection: NotesSelection;
}) {
  const { t } = useTranslation();
  const setSelection = useSetAtom(notesSelectionAtom);
  const isDelete = action === "delete";

  return (
    <SidebarFooter className="border-t">
      <div className="flex items-center gap-2">
        <div className="grid grow gap-1">
          <p className="text-xs leading-tight text-muted-foreground">
            {t(isDelete ? "notesBulkDelete" : "notesExportTitle")}
          </p>
          <p className="leading-tight font-bold" role="status">
            {t("notesSelected", { count: ids.size })}
          </p>
        </div>
        <IconActionButton
          label={t(isDelete ? "notesDeleteCancel" : "notesExportCancel")}
          variant="ghost"
          onClick={() => setSelection(null)}
        >
          <XIcon />
        </IconActionButton>
      </div>
      {isDelete ? (
        <DeleteSelected ids={[...ids]} onDone={() => setSelection(null)} />
      ) : (
        <ExportSelected ids={[...ids]} onDone={() => setSelection(null)} />
      )}
    </SidebarFooter>
  );
}

type SelectedNotesProps = { ids: string[]; onDone: () => void };

function DeleteSelected({ ids, onDone }: SelectedNotesProps) {
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const deleteMutation = useDeleteNotes({ onDeleted: onDone });

  return (
    <>
      <Button
        variant="destructive"
        disabled={ids.length === 0}
        onClick={() => setIsConfirmOpen(true)}
      >
        <Trash2Icon data-icon="inline-start" />
        {t("delete")}
      </Button>
      <ConfirmDialog
        open={isConfirmOpen}
        title={t("notesDeleteTitle", { count: ids.length })}
        description={t("notesDeleteDescription", { days: TRASH_DAYS })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate(ids)}
        onCancel={() => {
          setIsConfirmOpen(false);
          deleteMutation.reset();
        }}
      >
        <LinkingNotes ids={ids} />
      </ConfirmDialog>
    </>
  );
}

function ExportSelected({ ids, onDone }: SelectedNotesProps) {
  const { t } = useTranslation();
  const exportMutation = useMutation({
    mutationFn: exportNotes,
    onSuccess: (blob) => {
      downloadFile({ blob, name: ARCHIVE_NAME });
      onDone();
    },
  });

  return (
    <>
      <MutationError error={exportMutation.error} />
      <div className="flex gap-2">
        <SelectAllButton ids={ids} />
        <PendingButton
          className="grow"
          disabled={ids.length === 0}
          isPending={exportMutation.isPending}
          pendingLabel={t("notesExporting")}
          onClick={() => exportMutation.mutate(ids)}
        >
          <FileUpIcon data-icon="inline-start" />
          {t("notesExport")}
        </PendingButton>
      </div>
    </>
  );
}

function SelectAllButton({ ids }: Pick<SelectedNotesProps, "ids">) {
  const { t } = useTranslation();
  const setSelection = useSetAtom(notesSelectionAtom);
  // Not suspense: the footer is outside the boundary of the notes, and would take the whole sidebar with it.
  const { data: notes = [] } = useQuery(notesQueryOptions());
  const selectedIds = new Set(ids);
  const isAllSelected =
    notes.length > 0 && notes.every(({ id }) => selectedIds.has(id));
  const Icon = isAllSelected ? ListXIcon : ListChecksIcon;

  return (
    <Button
      variant="outline"
      disabled={notes.length === 0}
      onClick={() =>
        setSelection({
          action: "export",
          ids: new Set(isAllSelected ? [] : notes.map(({ id }) => id)),
        })
      }
    >
      <Icon data-icon="inline-start" />
      {t(isAllSelected ? "notesDeselectAll" : "notesSelectAll")}
    </Button>
  );
}
