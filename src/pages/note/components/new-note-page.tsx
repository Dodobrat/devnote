import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import type { EditorView } from "@uiw/react-codemirror";
import { useSetAtom } from "jotai";

import { notesApi } from "~/api/notes/notes";
import { toast } from "~/components/ui/toast";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { noteQueryKeys } from "~/queries/notes/notes";
import { setFolderOpenAtom, setNoteNumberedAtom } from "~/store/atoms";

import { useDraft } from "../hooks/use-draft";
import { leaveSavedNewNote } from "../lib/saved-new-note";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

const routeApi = getRouteApi("/note/new");

const CREATE_MUTATION_KEY = [...noteQueryKeys.all(), "create"];

export function NewNotePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { folderId = ROOT_FOLDER_ID } = routeApi.useSearch();
  const setFolderOpen = useSetAtom(setFolderOpenAtom);
  const setNoteNumbered = useSetAtom(setNoteNumberedAtom);
  // The note keeps it when it is saved and gets an id.
  const [hasLineNumbers, setHasLineNumbers] = useState(false);
  const { draft, setDraft, isDirty } = useDraft("");
  const viewRef = useRef<EditorView>(null);

  const createMutation = useMutation({
    mutationKey: CREATE_MUTATION_KEY,
    mutationFn: notesApi.create,
    onSuccess: async (note) => {
      setFolderOpen({ id: note.folderId, isOpen: true });
      if (hasLineNumbers) setNoteNumbered({ id: note.id, isNumbered: true });
      void queryClient.invalidateQueries({ queryKey: noteQueryKeys.all() });
      toast.add({
        type: "success",
        title: t("noteCreated", { title: note.title }),
      });
      if (viewRef.current)
        leaveSavedNewNote({ noteId: note.id, view: viewRef.current });
      await navigate({
        to: "/note/$noteId",
        params: { noteId: note.id },
        ignoreBlocker: true,
      });
    },
  });
  const create = () => {
    // Asked from the cache: `isPending` is from the last render, so a shortcut pressed twice would create two notes.
    const isCreating =
      queryClient.isMutating({ mutationKey: CREATE_MUTATION_KEY }) > 0;
    if (!isCreating) createMutation.mutate({ note: draft, folderId });
  };

  return (
    <>
      <NoteEditor
        title={t("noteUntitled")}
        folderId={folderId}
        actions={
          <SaveNoteButton
            isDirty={isDirty}
            disabled={createMutation.isPending}
            onSave={create}
          />
        }
        saveError={createMutation.error}
        value={draft}
        onChange={setDraft}
        onSave={create}
        hasLineNumbers={hasLineNumbers}
        onLineNumbersChange={setHasLineNumbers}
        onReady={(view) => {
          viewRef.current = view;
        }}
      />
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  );
}
