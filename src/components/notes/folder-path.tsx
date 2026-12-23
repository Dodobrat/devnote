import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { FolderIcon } from "lucide-react";

import { getFolderPath } from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import type { Note } from "~/schemas/notes/notes";

import { findBuiltInFolder } from "./built-in-folders";
import { ItemIcon } from "./item-icon";

// The folders a note is in, from the outermost one. Nothing for a note at the top level.
export function FolderPath({ folderId }: Pick<Note, "folderId">) {
  const { t } = useTranslation();
  // Not suspense: a note can be read and written without the names of its folders.
  const { data: folders = [] } = useQuery(foldersQueryOptions());

  const builtInFolder = findBuiltInFolder(folderId);
  const path = builtInFolder
    ? [{ id: folderId, name: t(builtInFolder.label), icon: null, color: null }]
    : getFolderPath({ folders, id: folderId });

  if (!path?.length) return null;
  return (
    <p
      // The icons are in the line of the text, so a long path ends in an ellipsis.
      className="truncate text-xs leading-tight text-muted-foreground [&_svg]:mr-1 [&_svg]:inline [&_svg]:size-3! [&_svg]:align-[-0.125em]"
      title={path.map(({ name }) => name).join(" / ")}
    >
      <span className="sr-only">{t("noteFolder")} </span>
      {path.map((folder, index) => (
        <Fragment key={folder.id}>
          {index > 0 && " / "}
          <ItemIcon
            item={folder}
            DefaultIcon={builtInFolder?.Icon ?? FolderIcon}
          />
          {folder.name}
        </Fragment>
      ))}
    </p>
  );
}
