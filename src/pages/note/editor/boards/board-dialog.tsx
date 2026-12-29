import { lazy, useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useBlocker } from "@tanstack/react-router";
import { Loader2Icon } from "lucide-react";

import { PendingButton } from "~/components/buttons/pending-button";
import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { MutationError } from "~/components/feedback/mutation-error";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog";
import { APP_HOTKEYS } from "~/constants/keyboard";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { storeBoard } from "~/lib/notes/boards";
import { boardQueryOptions } from "~/queries/notes/boards";

import type { Board } from "./board-canvas";
import { type OpenedBoard, putBoardInText } from "./note-boards";

const BoardCanvas = lazy(() =>
  import("./board-canvas").then(({ BoardCanvas }) => ({
    default: BoardCanvas,
  })),
);

// A drawing in a dialog as big as the screen allows. Every way to close it saves it: an undo in the text brings the last one back.
export function BoardDialog({
  view,
  imageId,
  onClose,
}: OpenedBoard & { onClose: () => void }) {
  const { t } = useTranslation();
  const boardRef = useRef<Board | null>(null);
  const { mutate, isPending, error } = useMutation({
    mutationFn: storeBoard,
    onSuccess: (savedId) => {
      putBoardInText({
        view,
        imageId,
        savedId,
        description: t("boardDescription"),
      });
      onClose();
    },
  });

  const saveAndClose = () => {
    if (isPending) return;
    // A text that is being typed is part of the drawing once its field loses the focus.
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    const board = boardRef.current;
    if (board?.hasChanges()) mutate(board.createImage);
    else onClose();
  };

  // The back button closes the drawing, not the note under it.
  useBlocker({
    shouldBlockFn: () => {
      saveAndClose();
      return true;
    },
    enableBeforeUnload: () => boardRef.current?.hasChanges() ?? false,
  });

  // Before Excalidraw gets the keys, and stopped there: the note under the drawing is saved with the same ones.
  useHotkey(APP_HOTKEYS.saveNote, () => saveAndClose(), {
    target: document.body,
    capture: true,
  });

  // The other keys are those of the drawing, not of the app: Escape puts a tool down, and Mod-Enter ends a text. Stopped on the
  // body, after React has had them, and not in an `onKeyDown`: Excalidraw removes the field of a text on some keys, and React
  // reports nothing from what is not in the page any more.
  const keepKeysInBoard = useEffectEvent((event: KeyboardEvent) => {
    if (boardRef.current) event.stopPropagation();
  });

  useEffect(() => {
    const controller = new AbortController();
    document.body.addEventListener("keydown", keepKeysInBoard, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, []);

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={(isOpen) => {
        if (!isOpen) saveAndClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={() => view.contentDOM}
        // Not moved or scaled as other dialogs are: Excalidraw measures where it is when it starts.
        className="inset-[clamp(0.5rem,3vw,2rem)] m-safe h-auto max-h-none w-auto max-w-none translate-none gap-0 p-0 data-open:zoom-in-100 data-closed:zoom-out-100"
      >
        <div className="flex items-center gap-2 border-b px-4 py-2">
          <DialogTitle className="grow">{t("boardTitle")}</DialogTitle>
          {error && (
            <Button variant="outline" onClick={onClose}>
              {t("discard")}
            </Button>
          )}
          <PendingButton isPending={isPending} onClick={saveAndClose}>
            {t("boardDone")}
            <TooltipShortcut className="rounded-sm pointer-coarse:hidden">
              {SHORTCUT_LABELS.saveNote}
            </TooltipShortcut>
          </PendingButton>
        </div>
        <div className="px-4 not-empty:py-2">
          <MutationError error={error} title={t("boardSaveFailed")} />
        </div>
        <div className="min-h-0 grow">
          <SectionErrorBoundary>
            <AnimatedSuspense fallback={<BoardPending />}>
              <StoredBoard
                imageId={imageId}
                onReady={(board) => {
                  boardRef.current = board;
                }}
              />
            </AnimatedSuspense>
          </SectionErrorBoundary>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StoredBoard({
  imageId,
  onReady,
}: Pick<OpenedBoard, "imageId"> &
  Pick<React.ComponentProps<typeof BoardCanvas>, "onReady">) {
  const { data: scene } = useSuspenseQuery(boardQueryOptions(imageId));
  return <BoardCanvas scene={scene} onReady={onReady} />;
}

function BoardPending() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-label={t("boardLoading")}
      className="flex h-full items-center justify-center text-muted-foreground"
    >
      <Loader2Icon className="animate-spin motion-reduce:animate-none" />
    </div>
  );
}
