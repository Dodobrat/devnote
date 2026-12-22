import { useTranslation } from "react-i18next";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { getRouteApi, useLocation } from "@tanstack/react-router";
import { useAtomValue } from "jotai";

import { notesApi } from "~/api/notes/notes";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import { RouteNotFound } from "~/components/route/not-found";
import { PageHeader, PageHeaderBar } from "~/components/route/page-header";
import { Skeleton } from "~/components/ui/skeleton";
import { updateSavedNoteInCache } from "~/lib/notes/notes-cache";
import { noteQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import { autosaveAtom } from "~/store/atoms";

import { useAutosave } from "../hooks/use-autosave";
import { useDraft } from "../hooks/use-draft";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

const routeApi = getRouteApi("/note/$noteId");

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
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isAutosaveOn = useAtomValue(autosaveAtom);
  const { cursorPosition } = useLocation({ select: ({ state }) => state });
  const { draft, setDraft, isDirty } = useDraft(note.note);

  const saveMutation = useMutation({
    mutationFn: notesApi.update,
    // One save after the other, so an older text never lands on a newer one.
    scope: { id: `note:${note.id}` },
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
        autosaveHint={t(
          isAutosaveOn ? "editorAutosaveOn" : "editorAutosaveOff",
        )}
        actions={
          <>
            <SaveNoteButton isDirty={isDirty} onSave={save} />
            <NoteActionsMenu note={note} align="end" />
          </>
        }
        saveError={saveMutation.error}
        value={draft}
        onChange={setDraft}
        onSave={save}
        initialCursor={cursorPosition}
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
      <Skeleton className="h-6 w-48" />
    </PageHeaderBar>
  );
}
