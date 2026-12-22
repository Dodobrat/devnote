import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import {
  ArrowUpRightIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  FolderInputIcon,
  LinkIcon,
  PaletteIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  TagsIcon,
  Trash2Icon,
} from "lucide-react";

import { notesApi } from "~/api/notes/notes";
import { ConfirmDialog } from "~/components/confirm-dialog";
import { IconMenuTrigger } from "~/components/icon-menu-trigger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { toast } from "~/components/ui/toast";
import { PINNED_FOLDER_ID } from "~/constants/folders";
import { useDeleteNotes } from "~/hooks/use-delete-notes";
import { downloadFile } from "~/lib/download-file";
import { normalizeError } from "~/lib/normalize-error";
import { getExportFileNames } from "~/lib/notes/export-notes";
import { noteQueryKeys } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

import { AppearanceDialog } from "./appearance-dialog";
import { EditNoteTitleDialog } from "./edit-note-title-dialog";
import { ManageTagsDialog } from "./manage-tags-dialog";
import { MoveToFolderDialog } from "./move-to-folder-dialog";
import { NoteDetails } from "./note-details";

type NoteActionsMenuProps = {
  note: Note;
  className?: string;
} & Pick<React.ComponentProps<typeof DropdownMenuContent>, "side" | "align">;

type NoteDialog = "tags" | "title" | "appearance" | "move" | "delete";

export function NoteActionsMenu({
  note,
  side,
  align,
  className,
}: NoteActionsMenuProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<NoteDialog | null>(null);
  const closeDialog = () => setOpenDialog(null);

  const isPinned = note.folderId === PINNED_FOLDER_ID;

  const pinMutation = useMutation({
    mutationFn: isPinned ? notesApi.unpin : notesApi.pin,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
    // A toast: the menu it was picked from is closed by then.
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("notePinFailed"),
        description: normalizeError(error, t),
      }),
  });
  const deleteMutation = useDeleteNotes();

  const linkProps = {
    to: "/note/$noteId",
    params: { noteId: note.id },
  } as const;

  const copyLink = async () => {
    const { href } = router.buildLocation(linkProps);
    try {
      await navigator.clipboard.writeText(
        new URL(href, window.location.origin).href,
      );
      toast.add({ type: "success", title: t("noteLinkCopied") });
    } catch {
      toast.add({ type: "error", title: t("noteLinkCopyFailed") });
    }
  };

  const download = () =>
    downloadFile({
      blob: new Blob([note.note], { type: "text/markdown" }),
      name: getExportFileNames([note])[0],
    });

  return (
    <>
      <DropdownMenu>
        <IconMenuTrigger
          label={t("noteActions")}
          variant="ghost"
          className={className}
        >
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent
          side={side}
          align={align}
          className="max-w-sm min-w-56"
        >
          <NoteDetails note={note} />
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setOpenDialog("tags")}>
            <TagsIcon />
            {t("noteManageTags")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDialog("title")}>
            <PencilIcon />
            {t("noteEditTitle")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDialog("appearance")}>
            <PaletteIcon />
            {t("appearanceChange")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => pinMutation.mutate(note.id)}>
            {isPinned ? <PinOffIcon /> : <PinIcon />}
            {t(isPinned ? "noteUnpin" : "notePin")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpenDialog("move")}>
            <FolderInputIcon />
            {t("foldersMove")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void copyLink()}>
            <LinkIcon />
            {t("noteCopyLink")}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link {...linkProps} target="_blank" />}>
            <ArrowUpRightIcon />
            {t("noteOpenInNewTab")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={download}>
            <DownloadIcon />
            {t("noteDownload")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2Icon />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ManageTagsDialog
        note={note}
        open={openDialog === "tags"}
        onClose={closeDialog}
      />
      <EditNoteTitleDialog
        note={note}
        open={openDialog === "title"}
        onClose={closeDialog}
      />
      <AppearanceDialog
        item={{ ...note, type: "note" }}
        name={note.title}
        open={openDialog === "appearance"}
        onClose={closeDialog}
      />
      <MoveToFolderDialog
        item={{ type: "note", id: note.id }}
        name={note.title}
        open={openDialog === "move"}
        onClose={closeDialog}
      />
      <ConfirmDialog
        open={openDialog === "delete"}
        title={t("noteDeleteTitle")}
        description={t("noteDeleteDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        pending={deleteMutation.isPending}
        pendingLabel={t("deleting")}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate([note.id])}
        onCancel={() => {
          closeDialog();
          deleteMutation.reset();
        }}
      />
    </>
  );
}
