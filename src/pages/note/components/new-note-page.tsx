import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import type { EditorView } from "@uiw/react-codemirror";
import { useSetAtom } from "jotai";

import { notesApi } from "~/api/notes/notes";
import { toast } from "~/components/ui/toast";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { FORMATTING_KEYS } from "~/constants/keyboard";
import { BUILT_IN_TEMPLATES } from "~/constants/note-templates";
import { getShortcutLabel, SHORTCUT_LABELS } from "~/lib/keyboard";
import { noteQueryKeys, noteQueryOptions } from "~/queries/notes/notes";
import {
  setContentsHiddenAtom,
  setFolderOpenAtom,
  setNoteNumberedAtom,
} from "~/store/atoms";

import { useDraft } from "../hooks/use-draft";
import { leaveSavedNewNote } from "../lib/saved-new-note";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { TemplateMenu } from "./template-menu";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

const routeApi = getRouteApi("/note/new");

const CREATE_MUTATION_KEY = [...noteQueryKeys.all(), "create"];

export function NewNotePage() {
  const { templateId = "" } = routeApi.useSearch();
  const builtInTemplate = BUILT_IN_TEMPLATES.find(
    ({ id }) => id === templateId,
  );
  // Not suspense: most new notes have no template. The loader has read the one there is.
  const { data: ownTemplate } = useQuery({
    ...noteQueryOptions(templateId),
    enabled: Boolean(templateId) && !builtInTemplate,
  });

  // Its address can still be opened after the template got a lock.
  const ownText = ownTemplate?.isLocked ? "" : ownTemplate?.note;

  return (
    <NewNote
      key={templateId}
      templateText={builtInTemplate?.text ?? ownText ?? ""}
    />
  );
}

function NewNote({ templateText }: { templateText: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { folderId = ROOT_FOLDER_ID } = routeApi.useSearch();
  const setFolderOpen = useSetAtom(setFolderOpenAtom);
  const setNoteNumbered = useSetAtom(setNoteNumberedAtom);
  const setContentsHidden = useSetAtom(setContentsHiddenAtom);
  // The note keeps these when it is saved and gets an id.
  const [hasLineNumbers, setHasLineNumbers] = useState(false);
  const [isContentsHidden, setIsContentsHidden] = useState(false);
  const { draft, setDraft, isDirty } = useDraft(templateText);
  const viewRef = useRef<EditorView>(null);

  const createMutation = useMutation({
    mutationKey: CREATE_MUTATION_KEY,
    mutationFn: notesApi.create,
    onSuccess: async (note) => {
      setFolderOpen({ id: note.folderId, isOpen: true });
      if (hasLineNumbers) setNoteNumbered({ id: note.id, isNumbered: true });
      if (isContentsHidden) setContentsHidden({ id: note.id, isHidden: true });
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
          <>
            <TemplateMenu folderId={folderId} />
            <SaveNoteButton
              isDirty={isDirty}
              disabled={createMutation.isPending}
              onSave={create}
            />
          </>
        }
        zenActions={
          <SaveNoteButton
            isDirty={isDirty}
            disabled={createMutation.isPending}
            variant="ghost"
            onSave={create}
          />
        }
        saveError={createMutation.error}
        isContentsHidden={isContentsHidden}
        onContentsHiddenChange={setIsContentsHidden}
        value={draft}
        onChange={setDraft}
        onSave={create}
        hasLineNumbers={hasLineNumbers}
        onLineNumbersChange={setHasLineNumbers}
        placeholder={t("editorPlaceholderNewNote", {
          runnableCode: getShortcutLabel(FORMATTING_KEYS.runnableCode),
          actions: SHORTCUT_LABELS.actionPalette,
          save: SHORTCUT_LABELS.saveNote,
        })}
        onReady={(view) => {
          viewRef.current = view;
        }}
      />
      <UnsavedChangesGuard isDirty={isDirty} />
    </>
  );
}
