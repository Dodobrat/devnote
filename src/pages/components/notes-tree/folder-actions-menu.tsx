import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  EllipsisVerticalIcon,
  FolderInputIcon,
  FolderPlusIcon,
  PaletteIcon,
  PencilIcon,
  StickyNotePlusIcon,
  Trash2Icon,
} from "lucide-react";

import { foldersApi } from "~/api/notes/folders";
import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { ConfirmDialog } from "~/components/dialogs/confirm-dialog";
import { AppearanceDialog } from "~/components/notes/appearance-dialog";
import { MoveToFolderDialog } from "~/components/notes/move-to-folder-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { useSidebar } from "~/components/ui/sidebar";
import { isBuiltInFolder } from "~/lib/notes/note-tree";
import { folderQueryKeys } from "~/queries/notes/folders";
import { noteQueryKeys } from "~/queries/notes/notes";
import type { Folder } from "~/schemas/notes/folders";

import { NewFolderDialog, RenameFolderDialog } from "../folder-name-dialog";

type FolderDialog = "new" | "rename" | "appearance" | "move" | "delete";

export function FolderActionsMenu({
  folder,
  className,
}: {
  folder: Pick<Folder, "id" | "name" | "icon" | "color">;
  className?: string;
}) {
  const { t } = useTranslation();
  const { isMobile } = useSidebar();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<FolderDialog | null>(null);
  const closeDialog = () => setOpenDialog(null);
  const { id, name } = folder;

  const deleteMutation = useMutation({
    mutationFn: foldersApi.delete,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: folderQueryKeys.all() }),
        queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
      ]),
  });

  return (
    <>
      <DropdownMenu>
        <IconMenuTrigger
          label={t("foldersActions", { name })}
          variant="ghost"
          className={className}
        >
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent
          side={isMobile ? "bottom" : "right"}
          align={isMobile ? "end" : "start"}
          className="min-w-48"
        >
          <DropdownMenuItem
            render={<Link to="/note/new" search={{ folderId: id }} />}
          >
            <StickyNotePlusIcon />
            {t("foldersNewNote")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDialog("new")}>
            <FolderPlusIcon />
            {t("foldersNew")}
          </DropdownMenuItem>
          {!isBuiltInFolder(id) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenDialog("rename")}>
                <PencilIcon />
                {t("foldersRename")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenDialog("appearance")}>
                <PaletteIcon />
                {t("appearanceChange")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenDialog("move")}>
                <FolderInputIcon />
                {t("foldersMove")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setOpenDialog("delete")}
              >
                <Trash2Icon />
                {t("delete")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <NewFolderDialog
        parentId={id}
        open={openDialog === "new"}
        onClose={closeDialog}
      />
      <RenameFolderDialog
        folder={folder}
        open={openDialog === "rename"}
        onClose={closeDialog}
      />
      <AppearanceDialog
        item={{ ...folder, type: "folder" }}
        name={name}
        open={openDialog === "appearance"}
        onClose={closeDialog}
      />
      <MoveToFolderDialog
        item={{ type: "folder", id }}
        name={name}
        open={openDialog === "move"}
        onClose={closeDialog}
      />
      <ConfirmDialog
        open={openDialog === "delete"}
        title={t("foldersDeleteTitle", { name })}
        description={t("foldersDeleteDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate(id)}
        onCancel={() => {
          closeDialog();
          deleteMutation.reset();
        }}
      />
    </>
  );
}
