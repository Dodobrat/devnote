import { useTranslation } from "react-i18next";

import { MutationError } from "~/components/mutation-error";
import { PageHeaderBar } from "~/components/route/page-header";
import { useDocumentTitle } from "~/hooks/use-document-title";

import { CodeEditor } from "./code-editor";
import { FolderPath } from "./folder-path";

type NoteEditorProps = {
  title: string;
  // Makes the title a button. Without it the title cannot be edited: a new note gets one when it is saved.
  onEditTitle?: () => void;
  folderId: string;
  // What the editor saves by itself, under the title.
  autosaveHint: string;
  actions: React.ReactNode;
  saveError: unknown;
} & React.ComponentProps<typeof CodeEditor>;

// The page of a note: its bar, then the editor over the rest of the screen.
export function NoteEditor({
  title,
  onEditTitle,
  folderId,
  autosaveHint,
  actions,
  saveError,
  ...editorProps
}: NoteEditorProps) {
  const { t } = useTranslation();
  useDocumentTitle(title);

  return (
    <div className="flex h-[calc(100svh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col">
      <PageHeaderBar>
        <div className="grid grow overflow-hidden">
          <FolderPath folderId={folderId} />
          <h1 className="flex text-lg leading-tight font-extrabold">
            {onEditTitle ? (
              <button
                type="button"
                className="cursor-pointer truncate rounded-sm outline-hidden hover:underline focus-visible:underline"
                title={t("noteEditTitle")}
                onClick={onEditTitle}
              >
                {title}
              </button>
            ) : (
              <span className="truncate">{title}</span>
            )}
          </h1>
          <p className="truncate text-sm leading-tight text-muted-foreground">
            {autosaveHint}
          </p>
        </div>
        <div className="flex items-center">{actions}</div>
      </PageHeaderBar>
      <div className="px-4 not-empty:pb-2">
        <MutationError error={saveError} title={t("editorSaveFailed")} />
      </div>
      <div className="min-h-0 grow">
        <CodeEditor {...editorProps} />
      </div>
    </div>
  );
}
