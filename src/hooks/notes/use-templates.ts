import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { TEMPLATES_FOLDER_ID } from "~/constants/folders";
import { BUILT_IN_TEMPLATES } from "~/constants/note-templates";
import { buildNoteTree, listNoteIdsInFolder } from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

// What a new note can start from: the templates of the app, and the user's own, which are the notes in the templates folder
// that are not locked.
export function useTemplates() {
  const { t } = useTranslation();
  // Not suspense: a new note can be written before they are there.
  const { data: folders = [] } = useQuery(foldersQueryOptions());
  const { data: notes = [] } = useQuery(notesQueryOptions());

  const ownIds = new Set(
    listNoteIdsInFolder({
      tree: buildNoteTree({ folders, notes }),
      folderId: TEMPLATES_FOLDER_ID,
    }),
  );
  return {
    builtInTemplates: BUILT_IN_TEMPLATES.map(({ id, label, icon }) => ({
      id,
      name: t(label),
      icon,
      color: null,
    })),
    ownTemplates: notes
      .filter(({ id, isLocked }) => ownIds.has(id) && !isLocked)
      .map(({ id, title, icon, color }) => ({ id, name: title, icon, color })),
  };
}
