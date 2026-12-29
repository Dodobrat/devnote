import { useTranslation } from "react-i18next";
import { PencilIcon, StickyNoteIcon } from "lucide-react";

import { MutationError } from "~/components/feedback/mutation-error";
import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { PageHeaderBar } from "~/components/route/page-header";
import { useDocumentTitle } from "~/hooks/use-document-title";
import type { Appearance } from "~/schemas/notes/appearance";

import { CodeEditor } from "../editor/code-editor";

const NO_APPEARANCE = { icon: null, color: null } as const satisfies Appearance;

type NoteEditorProps = {
  title: string;
  // Of the icon before the title. A new note has none yet.
  appearance?: Appearance;
  // Makes the title a button. Without it the title cannot be edited: a new note gets one when it is saved.
  onEditTitle?: () => void;
  actions: React.ReactNode;
  saveError: unknown;
  // Below the bar, as the error.
  notice?: React.ReactNode;
  // Takes the place of the editor while the text is hidden.
  lockedNote?: React.ReactNode;
} & React.ComponentProps<typeof CodeEditor>;

// The page of a note: its bar, then the editor over the rest of the screen.
export function NoteEditor({
  title,
  appearance = NO_APPEARANCE,
  onEditTitle,
  folderId,
  actions,
  saveError,
  notice,
  lockedNote,
  ...editorProps
}: NoteEditorProps) {
  const { t } = useTranslation();
  useDocumentTitle(title);

  return (
    <div className="flex h-[calc(var(--screen-height)-var(--twsa-inset-top)-var(--twsa-inset-bottom))] flex-col">
      <PageHeaderBar>
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted [&>svg]:size-5">
          <ItemIcon item={appearance} DefaultIcon={StickyNoteIcon} />
        </div>
        <div className="grid grow gap-0.5 overflow-hidden">
          <FolderPath folderId={folderId} />
          <h1 className="flex min-w-0 text-base leading-tight font-semibold">
            {onEditTitle ? (
              <button
                type="button"
                className="group flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm outline-hidden hover:underline focus-visible:underline"
                title={t("noteEditTitle")}
                onClick={onEditTitle}
              >
                <span className="truncate">{title}</span>
                {/* Always there on a touch screen, which has no hover. */}
                <PencilIcon className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100" />
              </button>
            ) : (
              <span className="truncate">{title}</span>
            )}
          </h1>
        </div>
        <div className="flex items-center gap-2">{actions}</div>
      </PageHeaderBar>
      <div className="grid gap-2 px-4 not-empty:pb-2">
        {!lockedNote && notice}
        <MutationError error={saveError} title={t("editorSaveFailed")} />
      </div>
      <div className="min-h-0 grow">
        {lockedNote ?? <CodeEditor folderId={folderId} {...editorProps} />}
      </div>
    </div>
  );
}
