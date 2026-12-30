import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  ArrowUpRightIcon,
  ClipboardTypeIcon,
  CopyPlusIcon,
  DownloadIcon,
  FolderInputIcon,
  LayoutTemplateIcon,
  LinkIcon,
  LockIcon,
  LockOpenIcon,
  type LucideIcon,
  PaletteIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  Trash2Icon,
} from "lucide-react";

import { notesApi } from "~/api/notes/notes";
import type { NoteDialog } from "~/components/notes/note-dialogs";
import { toast } from "~/components/ui/toast";
import { PINNED_FOLDER_ID, TEMPLATES_FOLDER_ID } from "~/constants/folders";
import { downloadFile } from "~/lib/download-file";
import { normalizeError } from "~/lib/errors";
import { exportNote, getExportFileName } from "~/lib/notes/export-notes";
import { listImageIds } from "~/lib/notes/note-images";
import { removeNoteLock } from "~/lib/notes/note-lock";
import { copyAsRichText } from "~/lib/notes/rich-text";
import { deviceUnlockQueryOptions } from "~/queries/notes/note-lock";
import { noteQueryKeys } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

type NoteAction = {
  label: string;
  Icon: LucideIcon;
  run: () => void;
  isDestructive?: boolean;
};

// What can be done with a note, in groups: for its menu and the command palette. Some of it asks for more in a dialog, which
// `NoteDialogs` renders.
export function useNoteActions({
  note,
  onOpenDialog,
}: {
  note: Note;
  onOpenDialog: (dialog: NoteDialog) => void;
}): NoteAction[][] {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const isPinned = note.folderId === PINNED_FOLDER_ID;
  const isTemplate = note.folderId === TEMPLATES_FOLDER_ID;
  // Not suspense: the other actions do not need it.
  const { data: canLock = false } = useQuery(deviceUnlockQueryOptions());

  // A toast: the menu the action was picked from is closed by then.
  const showError = (title: string) => (error: Error) =>
    toast.add({
      type: "error",
      title,
      description: normalizeError(error, t),
    });

  const pinMutation = useMutation({
    mutationFn: isPinned ? notesApi.unpin : notesApi.pin,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
    onError: showError(t("notePinFailed")),
  });

  const cloneMutation = useMutation({
    mutationFn: notesApi.clone,
    onSuccess: async (copy) => {
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({
        type: "success",
        title: t("noteCreated", { title: copy.title }),
      });
      await router.navigate({
        to: "/note/$noteId",
        params: { noteId: copy.id },
      });
    },
    onError: showError(t("noteCloneFailed")),
  });

  const templateMutation = useMutation({
    mutationFn: notesApi.saveAsTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({ type: "success", title: t("templateSaved") });
    },
    onError: showError(t("templateSaveFailed")),
  });

  const removeLockMutation = useMutation({
    mutationFn: removeNoteLock,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() }),
    onError: showError(t("noteLockRemoveFailed")),
  });

  const getUrl = () => {
    const { href } = router.buildLocation({
      to: "/note/$noteId",
      params: { noteId: note.id },
    });
    return new URL(href, window.location.origin).href;
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      toast.add({ type: "success", title: t("noteLinkCopied") });
    } catch {
      toast.add({ type: "error", title: t("noteLinkCopyFailed") });
    }
  };

  const copyRichTextMutation = useMutation({
    mutationFn: copyAsRichText,
    onSuccess: () =>
      toast.add({ type: "success", title: t("noteRichTextCopied") }),
    onError: showError(t("noteRichTextCopyFailed")),
  });

  const fileName = getExportFileName(note);
  const hasImages = listImageIds(note.note).length > 0;
  const downloadMutation = useMutation({
    mutationFn: exportNote,
    onSuccess: (blob) =>
      downloadFile({
        blob,
        name: hasImages ? fileName.replace(/md$/, "zip") : fileName,
      }),
    onError: showError(t("noteDownloadFailed")),
  });

  return [
    [
      {
        label: t("noteEditTitle"),
        Icon: PencilIcon,
        run: () => onOpenDialog("title"),
      },
      {
        label: t("appearanceChange"),
        Icon: PaletteIcon,
        run: () => onOpenDialog("appearance"),
      },
      {
        label: t(isPinned ? "noteUnpin" : "notePin"),
        Icon: isPinned ? PinOffIcon : PinIcon,
        run: () => pinMutation.mutate(note.id),
      },
      {
        label: t("foldersMove"),
        Icon: FolderInputIcon,
        run: () => onOpenDialog("move"),
      },
      ...(note.isLocked || canLock
        ? [
            {
              label: t(note.isLocked ? "noteLockRemove" : "noteLock"),
              Icon: note.isLocked ? LockOpenIcon : LockIcon,
              run: note.isLocked
                ? () => removeLockMutation.mutate(note.id)
                : () => onOpenDialog("lock"),
            },
          ]
        : []),
    ],
    [
      {
        label: t("noteClone"),
        Icon: CopyPlusIcon,
        run: () => cloneMutation.mutate(note.id),
      },
      // A new note from a locked one would show its text.
      ...(note.isLocked
        ? []
        : [
            isTemplate
              ? {
                  label: t("templateNewNote"),
                  Icon: LayoutTemplateIcon,
                  run: () =>
                    void router.navigate({
                      to: "/note/new",
                      search: { templateId: note.id },
                    }),
                }
              : {
                  label: t("templateSave"),
                  Icon: LayoutTemplateIcon,
                  run: () => templateMutation.mutate(note.id),
                },
          ]),
    ],
    [
      {
        label: t("noteCopyLink"),
        Icon: LinkIcon,
        run: () => void copyLink(),
      },
      {
        label: t("noteCopyRichText"),
        Icon: ClipboardTypeIcon,
        run: () => copyRichTextMutation.mutate(note),
      },
      {
        label: t("noteOpenInNewTab"),
        Icon: ArrowUpRightIcon,
        run: () => window.open(getUrl(), "_blank", "noopener"),
      },
      {
        label: t(hasImages ? "noteDownloadZip" : "noteDownload"),
        Icon: DownloadIcon,
        run: () => downloadMutation.mutate(note),
      },
    ],
    [
      {
        label: t("delete"),
        Icon: Trash2Icon,
        run: () => onOpenDialog("delete"),
        isDestructive: true,
      },
    ],
  ];
}
