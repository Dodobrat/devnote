import { useTranslation } from "react-i18next";
import { PencilIcon } from "lucide-react";

import { MutationError } from "~/components/mutation-error";
import { FolderPath } from "~/components/notes/folder-path";
import { PageHeaderBar } from "~/components/route/page-header";
import { useDocumentTitle } from "~/hooks/use-document-title";

import { CodeEditor } from "./code-editor";

type NoteEditorProps = {
  title: string;
  // Before the title.
  icon?: React.ReactNode;
  // Makes the title a button. Without it the title cannot be edited: a new note gets one when it is saved.
  onEditTitle?: () => void;
  actions: React.ReactNode;
  saveError: unknown;
} & React.ComponentProps<typeof CodeEditor>;

// The page of a note: its bar, then the editor over the rest of the screen.
export function NoteEditor({
  title,
  icon,
  onEditTitle,
  folderId,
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
          <h1 className="flex min-w-0 items-center gap-1.5 text-lg leading-tight font-extrabold [&>svg]:size-5 [&>svg]:shrink-0">
            {icon}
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
        <div className="flex items-center">{actions}</div>
      </PageHeaderBar>
      <div className="px-4 not-empty:pb-2">
        <MutationError error={saveError} title={t("editorSaveFailed")} />
      </div>
      <div className="min-h-0 grow">
        <CodeEditor folderId={folderId} {...editorProps} />
      </div>
    </div>
  );
}
