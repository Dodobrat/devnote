import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { StickyNoteIcon, Trash2Icon, Undo2Icon } from "lucide-react";

import { trashApi } from "~/api/notes/trash";
import { IconActionButton } from "~/components/buttons/icon-action-button";
import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";
import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { Skeleton } from "~/components/ui/skeleton";
import { TRASH_DAYS } from "~/constants/trash";
import { useRestoreNotes } from "~/hooks/notes/use-restore-notes";
import { trashQueryKeys, trashQueryOptions } from "~/queries/notes/trash";
import type { TrashedNote } from "~/schemas/notes/trash";

export function TrashPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader title={t("navTrash")} />
      <PageContent>
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<TrashedNotesSkeleton />}>
            <TrashedNotes />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </PageContent>
    </>
  );
}

function TrashedNotes() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: notes } = useSuspenseQuery(trashQueryOptions());
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  // Kept while the dialog closes, so its title does not change.
  const [idsToDelete, setIdsToDelete] = useState<TrashedNote["id"][]>([]);
  const deleteMutation = useMutation({
    mutationFn: trashApi.delete,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trashQueryKeys.all() });
      setIsConfirmOpen(false);
    },
  });
  const confirmDelete = (ids: TrashedNote["id"][]) => {
    setIdsToDelete(ids);
    setIsConfirmOpen(true);
  };

  return (
    <>
      {notes.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Trash2Icon />
            </EmptyMedia>
            <EmptyTitle>{t("trashEmpty")}</EmptyTitle>
            <EmptyDescription>
              {t("trashDescription", { days: TRASH_DAYS })}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center gap-4">
            <p className="grow text-sm text-muted-foreground">
              {t("trashDescription", { days: TRASH_DAYS })}
            </p>
            <Button
              variant="destructive"
              onClick={() => confirmDelete(notes.map(({ id }) => id))}
            >
              {t("trashDeleteAll")}
            </Button>
          </div>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card text-card-foreground">
            {notes.map((note) => (
              <TrashedNoteItem
                key={note.id}
                note={note}
                onDelete={() => confirmDelete([note.id])}
              />
            ))}
          </ul>
        </div>
      )}
      <ConfirmDialog
        open={isConfirmOpen}
        title={t("trashDeleteTitle", { count: idsToDelete.length })}
        description={t("trashDeleteDescription")}
        confirmLabel={t("trashDelete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate(idsToDelete)}
        onCancel={() => {
          setIsConfirmOpen(false);
          deleteMutation.reset();
        }}
      />
    </>
  );
}

function TrashedNoteItem({
  note,
  onDelete,
}: {
  note: TrashedNote;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const restoreMutation = useRestoreNotes();
  const formatDate = (date: Date) => format(date, "dd MMM yyyy");

  return (
    <li className="flex items-center gap-3 p-4 [&>svg]:size-4 [&>svg]:shrink-0">
      <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
      <div className="grid min-w-0 grow gap-1">
        <FolderPath folderId={note.folderId} />
        <p className="font-medium wrap-anywhere">{note.title}</p>
        <p className="text-xs text-muted-foreground">
          {t("trashDates", {
            deletedAt: formatDate(note.deletedAt),
            keptUntil: formatDate(addDays(note.deletedAt, TRASH_DAYS)),
          })}
        </p>
      </div>
      <IconActionButton
        label={t("trashRestore")}
        disabled={restoreMutation.isPending}
        onClick={() => restoreMutation.mutate([note.id])}
      >
        <Undo2Icon />
      </IconActionButton>
      <IconActionButton
        label={t("trashDelete")}
        variant="destructive"
        onClick={onDelete}
      >
        <Trash2Icon />
      </IconActionButton>
    </li>
  );
}

function TrashedNotesSkeleton() {
  return (
    <div aria-hidden className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-9 w-24" />
      </div>
      <Skeleton className="h-60 rounded-xl" />
    </div>
  );
}
