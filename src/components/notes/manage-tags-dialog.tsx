import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  CirclePlusIcon,
  SquareCheckBigIcon,
  SquareIcon,
  TagIcon,
  Trash2Icon,
} from "lucide-react";

import { tagsApi } from "~/api/notes/tags";
import { AnimatedSuspense } from "~/components/animated-suspense";
import { ConfirmDialog } from "~/components/confirm-dialog";
import { DialogBody } from "~/components/dialog-body";
import { createDefaultFormValidation } from "~/components/form/config";
import { useAppForm } from "~/components/form/utils";
import { IconActionButton } from "~/components/icon-action-button";
import { MutationError } from "~/components/mutation-error";
import { SectionErrorBoundary } from "~/components/section-error-boundary";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Skeleton } from "~/components/ui/skeleton";
import { toast } from "~/components/ui/toast";
import { noteQueryKeys } from "~/queries/notes/notes";
import { tagQueryKeys, tagsQueryOptions } from "~/queries/notes/tags";
import type { Note } from "~/schemas/notes/notes";
import { createTagFormSchema } from "~/schemas/notes/tags";

type TaggedNote = Pick<Note, "id" | "tags">;

type ManageTagsDialogProps = {
  note: TaggedNote;
  open: boolean;
  onClose: () => void;
};

export function ManageTagsDialog({
  note,
  open,
  onClose,
}: ManageTagsDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("noteManageTags")}</DialogTitle>
          <DialogDescription>{t("tagsDescription")}</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <SectionErrorBoundary>
            <AnimatedSuspense fallback={<Skeleton className="h-32" />}>
              <NoteTags note={note} />
            </AnimatedSuspense>
          </SectionErrorBoundary>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function NoteTags({ note }: { note: TaggedNote }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: tags } = useSuspenseQuery(tagsQueryOptions());

  const createMutation = useMutation({
    mutationFn: tagsApi.create,
    onSuccess: async (_, name) => {
      await queryClient.invalidateQueries({ queryKey: tagQueryKeys.all() });
      toast.add({ type: "success", title: t("tagsCreated", { name }) });
    },
  });

  // One field for both: what is typed narrows the list, and submitting creates it.
  const form = useAppForm({
    ...createDefaultFormValidation(createTagFormSchema(tags)),
    defaultValues: { name: "" },
    onSubmit: async ({ value, formApi }) => {
      await createMutation.mutateAsync(value.name.trim());
      formApi.reset();
    },
  });

  return (
    <>
      <form.AppForm>
        <form.Form className="flex flex-col gap-3">
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label={t("tagsName")}
                placeholder={t("tagsNamePlaceholder")}
                autoComplete="off"
              />
            )}
          </form.AppField>
          <form.SubmitButton variant="outline">
            <CirclePlusIcon data-icon="inline-start" />
            {t("tagsCreate")}
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <MutationError error={createMutation.error} />
      <form.Subscribe selector={({ values }) => values.name}>
        {(search) => <TagOptions note={note} tags={tags} search={search} />}
      </form.Subscribe>
    </>
  );
}

function TagOptions({
  note,
  tags,
  search,
}: {
  note: TaggedNote;
  tags: readonly string[];
  search: string;
}) {
  const { t } = useTranslation();
  const searchText = search.trim().toLowerCase();
  const foundTags = tags.filter((tag) =>
    tag.toLowerCase().includes(searchText),
  );

  if (foundTags.length === 0)
    return <p className="text-muted-foreground">{t("tagsEmpty")}</p>;

  return (
    <ul className="grid gap-2">
      {foundTags.map((tag) => (
        <li key={tag}>
          <TagOption note={note} tag={tag} />
        </li>
      ))}
    </ul>
  );
}

function TagOption({ note, tag }: { note: TaggedNote; tag: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const isAssigned = note.tags.includes(tag);

  const toggleMutation = useMutation({
    mutationFn: isAssigned ? tagsApi.unassign : tagsApi.assign,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
  });
  const deleteMutation = useMutation({
    mutationFn: tagsApi.delete,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tagQueryKeys.all() }),
        queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
      ]);
      toast.add({ type: "success", title: t("tagsDeleted") });
    },
  });

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="min-w-0 grow justify-start"
          aria-pressed={isAssigned}
          disabled={toggleMutation.isPending}
          onClick={() => toggleMutation.mutate({ noteId: note.id, tag })}
        >
          <TagIcon data-icon="inline-start" />
          <span className="grow truncate text-left">{tag}</span>
          {isAssigned ? <SquareCheckBigIcon /> : <SquareIcon />}
        </Button>
        <IconActionButton
          label={t("tagsDelete", { name: tag })}
          variant="ghost"
          onClick={() => setIsDeleteOpen(true)}
        >
          <Trash2Icon className="text-destructive" />
        </IconActionButton>
      </div>
      <MutationError error={toggleMutation.error} />
      <ConfirmDialog
        open={isDeleteOpen}
        title={t("tagsDeleteTitle")}
        description={t("tagsDeleteDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate(tag)}
        onCancel={() => {
          setIsDeleteOpen(false);
          deleteMutation.reset();
        }}
      />
    </div>
  );
}
