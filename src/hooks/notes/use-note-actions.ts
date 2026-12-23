import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  ArrowUpRightIcon,
  CopyPlusIcon,
  DownloadIcon,
  FolderInputIcon,
  LayoutTemplateIcon,
  LinkIcon,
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
import { exportNotes, getExportFileNames } from "~/lib/notes/export-notes";
import { listImageIds } from "~/lib/notes/note-images";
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
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("noteCloneFailed"),
        description: normalizeError(error, t),
      }),
  });
  const templateMutation = useMutation({
    mutationFn: notesApi.saveAsTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({ type: "success", title: t("templateSaved") });
    },
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("templateSaveFailed"),
        description: normalizeError(error, t),
      }),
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

  const [fileName] = getExportFileNames([note]);
  // With its images when it has some, which takes a zip.
  const hasImages = listImageIds(note.note).length > 0;
  const zipMutation = useMutation({
    mutationFn: exportNotes,
    onSuccess: (blob) =>
      downloadFile({ blob, name: fileName.replace(/md$/, "zip") }),
    onError: (error) =>
      toast.add({
        type: "error",
        title: t("noteDownloadFailed"),
        description: normalizeError(error, t),
      }),
  });
  const download = () => {
    if (hasImages) return zipMutation.mutate([note.id]);
    downloadFile({
      blob: new Blob([note.note], { type: "text/markdown" }),
      name: fileName,
    });
  };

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
    ],
    [
      {
        label: t("noteClone"),
        Icon: CopyPlusIcon,
        run: () => cloneMutation.mutate(note.id),
      },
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
    ],
    [
      {
        label: t("noteCopyLink"),
        Icon: LinkIcon,
        run: () => void copyLink(),
      },
      {
        label: t("noteOpenInNewTab"),
        Icon: ArrowUpRightIcon,
        run: () => window.open(getUrl(), "_blank", "noopener"),
      },
      {
        label: t(hasImages ? "noteDownloadZip" : "noteDownload"),
        Icon: DownloadIcon,
        run: download,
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
