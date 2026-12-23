import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckIcon, FolderIcon } from "lucide-react";

import { DialogBody } from "~/components/dialogs/dialog-body";
import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { MutationError } from "~/components/feedback/mutation-error";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Skeleton } from "~/components/ui/skeleton";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { useMoveTreeItem } from "~/hooks/notes/use-move-tree-item";
import {
  buildNoteTree,
  findSiblings,
  LAST_INDEX,
  listDestinations,
  type TreeItem,
} from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

import { findBuiltInFolder } from "./built-in-folders";
import { ItemIcon } from "./item-icon";

type MoveToFolderDialogProps = {
  item: TreeItem;
  name: string;
  open: boolean;
  onClose: () => void;
};

export function MoveToFolderDialog({
  item,
  name,
  open,
  onClose,
}: MoveToFolderDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">
            {t("foldersMoveTitle", { name })}
          </DialogTitle>
          <DialogDescription>{t("foldersMoveDescription")}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <SectionErrorBoundary>
            <AnimatedSuspense fallback={<Skeleton className="h-32" />}>
              <Destinations item={item} onDone={onClose} />
            </AnimatedSuspense>
          </SectionErrorBoundary>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function Destinations({
  item,
  onDone,
}: {
  item: TreeItem;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const { data: notes } = useSuspenseQuery(notesQueryOptions());
  const moveMutation = useMoveTreeItem();

  const tree = buildNoteTree({ folders, notes });
  const currentFolderId = findSiblings({ tree, item })?.folderId;
  const getName = ({ id, name }: { id: string; name: string }) => {
    const builtInFolder = findBuiltInFolder(id);
    if (builtInFolder) return t(builtInFolder.label);
    return id === ROOT_FOLDER_ID ? t("foldersTopLevel") : name;
  };

  return (
    <div className="grid gap-2">
      <MutationError error={moveMutation.error} />
      <ul>
        {listDestinations({ tree, item }).map(({ id, depth, ...folder }) => (
          <li key={id} style={{ paddingInlineStart: `${depth}rem` }}>
            <Button
              variant="ghost"
              className="w-full justify-start"
              aria-current={id === currentFolderId ? "location" : undefined}
              disabled={id === currentFolderId || moveMutation.isPending}
              onClick={() =>
                moveMutation.mutate(
                  { item, folderId: id, index: LAST_INDEX },
                  { onSuccess: onDone },
                )
              }
            >
              <ItemIcon item={folder} DefaultIcon={FolderIcon} />
              <span className="grow truncate text-left">
                {getName({ id, name: folder.name })}
              </span>
              {id === currentFolderId && <CheckIcon />}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
