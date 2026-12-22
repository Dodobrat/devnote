import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { PINNED_FOLDER_ID } from "~/constants/folders";
import { getFolderPath } from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import type { Note } from "~/schemas/notes/notes";

// The folders a note is in, from the outermost one. Nothing for a note at the top level.
export function FolderPath({ folderId }: Pick<Note, "folderId">) {
  const { t } = useTranslation();
  // Not suspense: a note can be read and written without the names of its folders.
  const { data: folders = [] } = useQuery(foldersQueryOptions());

  const path =
    folderId === PINNED_FOLDER_ID
      ? t("notesPinned")
      : getFolderPath({ folders, id: folderId })
          ?.map(({ name }) => name)
          .join(" / ");

  if (!path) return null;
  return (
    <p
      className="truncate text-xs leading-tight text-muted-foreground"
      title={path}
    >
      <span className="sr-only">{t("noteFolder")} </span>
      {path}
    </p>
  );
}
