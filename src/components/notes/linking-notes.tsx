import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { listLinkingNotes } from "~/lib/notes/note-links";
import { notesQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

import { FolderPath } from "./folder-path";

// The notes with a link to the ones about to be deleted. Nothing when there are none.
export function LinkingNotes({ ids }: { ids: readonly Note["id"][] }) {
  const { t } = useTranslation();
  // Not suspense: the sidebar has read the notes already, and shows the error when it could not.
  const { data: notes = [] } = useQuery(notesQueryOptions());
  const linkingNotes = listLinkingNotes({ notes, ids });

  if (linkingNotes.length === 0) return null;
  return (
    <div className="grid min-w-0 gap-2 text-sm">
      <p>{t("notesLinkedFrom", { count: linkingNotes.length })}</p>
      <ul className="grid max-h-48 gap-2 overflow-y-auto rounded-md border p-3">
        {linkingNotes.map(({ id, title, folderId }) => (
          <li key={id} className="min-w-0">
            <FolderPath folderId={folderId} />
            <p className="font-medium wrap-anywhere">{title}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
