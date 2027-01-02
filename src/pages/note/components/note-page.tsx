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
import { LockIcon } from "lucide-react";

import { notesApi } from "~/api/notes/notes";
import { IconActionButton } from "~/components/buttons/icon-action-button";
import { EditNoteTitleDialog } from "~/components/notes/edit-note-title-dialog";
import { NoteActionsMenu } from "~/components/notes/note-actions-menu";
import { RouteNotFound } from "~/components/route/not-found";
import { PageHeader, PageHeaderBar } from "~/components/route/page-header";
import { ButtonGroup } from "~/components/ui/button-group";
import { Skeleton } from "~/components/ui/skeleton";
import { LOCK_IDLE_MS } from "~/constants/note-editor";
import {
  noteQueryKeys,
  noteQueryOptions,
  notesQueryOptions,
} from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";
import {
  autosaveAtom,
  hiddenContentsNotesAtom,
  numberedNotesAtom,
  setContentsHiddenAtom,
  setNoteNumberedAtom,
} from "~/store/atoms";

import { useAutosave } from "../hooks/use-autosave";
import { useDraft } from "../hooks/use-draft";
import { useIdle } from "../hooks/use-idle";
import { useShowFoundText } from "../hooks/use-show-found-text";
import { continueSavedNewNote } from "../lib/saved-new-note";
import { LinkedFromMenu } from "./linked-from-menu";
import { LockedNote } from "./locked-note";
import { NoteConflict } from "./note-conflict";
import { NoteEditor } from "./note-editor";
import { SaveNoteButton } from "./save-note-button";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

const routeApi = getRouteApi("/note/$noteId");

// Puts a note whose text was saved in the cache as it is, so an autosave does not read every note again. Its title, folder
// and order did not change, so the list stays in order.
const updateSavedNoteInCache = async ({
  queryClient,
  note,
}: {
  queryClient: QueryClient;
  note: Note;
}) => {
  const queryKey = noteQueryKeys.detail(note.id);
  // One that started before the save would put the older text back.
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, note);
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

// Of a locked note: just opened by the user, so it asks for the unlock, or unlocked, or locked again since.
type LockState = "opened" | "unlocked" | "locked";

function SavedNote({ note }: { note: Note }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isAutosaveOn = useAtomValue(autosaveAtom);
  const hasLineNumbers = useAtomValue(numberedNotesAtom).includes(note.id);
  const setNoteNumbered = useSetAtom(setNoteNumberedAtom);
  const isContentsHidden = useAtomValue(hiddenContentsNotesAtom).includes(
    note.id,
  );
  const setContentsHidden = useSetAtom(setContentsHiddenAtom);
  const { draft, setDraft, isDirty, hasConflict, addSentText } = useDraft(
    note.note,
  );
  const [isTitleDialogOpen, setIsTitleDialogOpen] = useState(false);
  const [view, setView] = useState<EditorView | null>(null);
  useShowFoundText({ noteId: note.id, view });

  // Here and not around the page: a draft that is not saved yet outlives the editor when the note locks itself.
  const [lockState, setLockState] = useState<LockState>(
    note.isLocked ? "opened" : "locked",
  );
  // Without its lock there is nothing to unlock, and once it gets one again it hides right away.
  if (!note.isLocked && lockState !== "locked") setLockState("locked");
  const isUnlocked = note.isLocked && lockState === "unlocked";
  const hideText = () => setLockState("locked");
  useIdle({ enabled: isUnlocked, idleMs: LOCK_IDLE_MS, onIdle: hideText });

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

  // With a conflict only the user decides which text stays.
  const canAutosave = isAutosaveOn && !hasConflict;
  useAutosave({ draft, enabled: canAutosave && isDirty, onSave: save });

  return (
    <>
      <NoteEditor
        title={note.title}
        appearance={note}
        onEditTitle={() => setIsTitleDialogOpen(true)}
        folderId={note.folderId}
        actions={
          <>
            <LinkedFromMenu noteId={note.id} />
            <ButtonGroup>
              {isUnlocked && (
                <IconActionButton label={t("noteLockNow")} onClick={hideText}>
                  <LockIcon />
                </IconActionButton>
              )}
              <SaveNoteButton isDirty={isDirty} onSave={save} />
              <NoteActionsMenu note={note} variant="outline" align="end" />
            </ButtonGroup>
          </>
        }
        zenActions={
          <>
            {isUnlocked && (
              <IconActionButton
                label={t("noteLockNow")}
                variant="ghost"
                onClick={hideText}
              >
                <LockIcon />
              </IconActionButton>
            )}
            <SaveNoteButton
              // With autosave the mark would come and go beside the text all the time.
              isDirty={isDirty && !canAutosave}
              variant="ghost"
              onSave={save}
            />
          </>
        }
        saveError={saveMutation.error}
        notice={
          hasConflict && (
            <NoteConflict onShowOther={() => setDraft(note.note)} />
          )
        }
        lockedNote={
          note.isLocked && !isUnlocked ? (
            <LockedNote
              isAskedAtOnce={lockState === "opened"}
              onUnlock={() => setLockState("unlocked")}
            />
          ) : undefined
        }
        isContentsHidden={isContentsHidden}
        onContentsHiddenChange={(isHidden) =>
          setContentsHidden({ id: note.id, isHidden })
        }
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
          canAutosave ? () => saveMutation.mutateAsync(changes) : undefined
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
