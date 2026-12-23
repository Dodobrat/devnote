import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { Extension } from "@uiw/react-codemirror";

import { BUILT_IN_FOLDERS } from "~/components/notes/built-in-folders";
import type { LinkTarget } from "~/lib/notes/note-link-paths";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { noteQueryOptions, notesQueryOptions } from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

import { noteLinksFacet } from "./note-links";

// Only what a link shows: the result stays the same object when a text is saved, so the editor is not configured again.
const toLinkTargets = (notes: Note[]): LinkTarget[] =>
  notes.map(({ id, title, folderId, icon, color }) => ({
    id,
    title,
    folderId,
    icon,
    color,
  }));

// Gives the editor the notes to link to. `folderId` is the folder of the note being edited.
export function useNoteLinks(folderId: string): Extension {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Not suspense: a note can be read and written before the others are there.
  const { data: folders } = useQuery(foldersQueryOptions());
  const { data: notes } = useQuery({
    ...notesQueryOptions(),
    select: toLinkTargets,
  });

  if (!folders || !notes) return [];
  return noteLinksFacet.of({
    folders,
    notes,
    folderId,
    builtInFolders: BUILT_IN_FOLDERS.map(({ id, label }) => ({
      id,
      name: t(label),
      icon: null,
      color: null,
    })),
    openPath: (path) => void navigate({ href: path }),
    loadNote: (id) => queryClient.query(noteQueryOptions(id)),
  });
}
