import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type QueryClient,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { EditorView } from "@uiw/react-codemirror";
import { useAtomValue, useSetAtom } from "jotai";

import { notesApi } from "~/api/notes/notes";
import { EditNoteTitleDialog } from "~/components/notes/edit-note-title-dialog";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import { RouteNotFound } from "~/components/route/not-found";
import { PageHeader, PageHeaderBar } from "~/components/route/page-header";
import { ButtonGroup } from "~/components/ui/button-group";
import { Skeleton } from "~/components/ui/skeleton";
import {
  noteQueryKeys,
  noteQueryOptions,
  notesQueryOptions,
} from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveAtom,
  numberedNotesAtom,
  setNoteNumberedAtom,
} from "~/store/atoms";

import { useAutosave } from "../hooks/use-autosave";
import { useDraft } from "../hooks/use-draft";
import { useShowFoundText } from "../hooks/use-show-found-text";
import { continueSavedNewNote } from "../lib/saved-new-note";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

const routeApi = getRouteApi("/note/$noteId");

// Puts a note whose text was saved in the cache as it is, so an autosave does not read every note again. Its title, folder
// and order did not change, so the list stays in order.
const updateSavedNoteInCache = ({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) => {
  queryClient.setQueryData(noteQueryKeys.detail(note.id), note);
  queryClient.setQueryData(notesQueryOptions().queryKey, (notes) =>
    notes?.map((other) => (other.id === note.id ? note : other)),
  );
};

export function NotePage() {
  const { t } = useTranslation();
  const { noteId } = routeApi.useParams();
  const { data: note } = useSuspenseQuery(noteQueryOptions(noteId));

  if (!note)
    return (
      <>
        <PageHeader title={t("notFoundTitle")} />
        <RouteNotFound />
      </>
    );

  return <SavedNote key={note.id} note={note} />;
}

function SavedNote({ note }: { note: Note }) {
  const queryClient = useQueryClient();
  const isAutosaveOn = useAtomValue(autosaveAtom);
  const hasLineNumbers = useAtomValue(numberedNotesAtom).includes(note.id);
  const setNoteNumbered = useSetAtom(setNoteNumberedAtom);
  const { draft, setDraft, isDirty, addSentText } = useDraft(note.note);
  const [isTitleDialogOpen, setIsTitleDialogOpen] = useState(false);
  const [view, setView] = useState<EditorView | null>(null);
  useShowFoundText({ noteId: note.id, view });

  const saveMutation = useMutation({
    mutationFn: (changes: Pick<Note, "id" | "note">) =>
      notesApi.update(changes),
    // One save after the other, so an older text never lands on a newer one.
    scope: { id: `note:${note.id}` },
    onMutate: ({ note: text }) => addSentText(text),
    onSuccess: (saved) => updateSavedNoteInCache({ queryClient, note: saved }),
  });
  const changes = { id: note.id, note: draft };
  const save = () => {
    if (isDirty) saveMutation.mutate(changes);
  };

  useAutosave({ draft, enabled: isAutosaveOn && isDirty, onSave: save });

  return (
    <>
      <NoteEditor
        title={note.title}
        appearance={note}
        onEditTitle={() => setIsTitleDialogOpen(true)}
        folderId={note.folderId}
        actions={
          <ButtonGroup>
            <SaveNoteButton isDirty={isDirty} onSave={save} />
            <NoteActionsMenu note={note} variant="outline" align="end" />
          </ButtonGroup>
        }
        saveError={saveMutation.error}
        value={draft}
        onChange={setDraft}
        onSave={save}
        hasLineNumbers={hasLineNumbers}
        onLineNumbersChange={(isNumbered) =>
          setNoteNumbered({ id: note.id, isNumbered })
        }
        onReady={(readyView) => {
          continueSavedNewNote({ noteId: note.id, view: readyView });
          setView(readyView);
        }}
      />
      <EditNoteTitleDialog
        note={note}
        open={isTitleDialogOpen}
        onClose={() => setIsTitleDialogOpen(false)}
      />
      <UnsavedChangesGuard
        isDirty={isDirty}
        saveBeforeLeaving={
          isAutosaveOn ? () => saveMutation.mutateAsync(changes) : undefined
        }
      />
    </>
  );
}

export function NotePagePending() {
  return (
    <PageHeaderBar>
      <Skeleton className="size-9" />
      <Skeleton className="h-5 w-48" />
    </PageHeaderBar>
  );
}
