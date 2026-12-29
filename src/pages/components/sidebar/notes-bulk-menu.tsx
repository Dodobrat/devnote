import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, type LinkProps } from "@tanstack/react-router";
import type { ParseKeysWithoutVariables } from "i18next";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  ActivityIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  FoldVerticalIcon,
  type LucideIcon,
  RecycleIcon,
  Trash2Icon,
  UnfoldVerticalIcon,
  UploadIcon,
  WaypointsIcon,
} from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { BUILT_IN_FOLDERS } from "~/components/notes/built-in-folders";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { useSidebar } from "~/components/ui/sidebar";
import { foldersQueryOptions } from "~/queries/notes/folders";
import {
  notesSearchAtom,
  notesSelectionAtom,
  openFoldersAtom,
} from "~/store/atoms";

import { ImportNotesDialog } from "../import-notes-dialog";

const PAGES = [
  { to: "/app/map", label: "navMap", Icon: WaypointsIcon },
  { to: "/app/activity", label: "navActivity", Icon: ActivityIcon },
  { to: "/app/trash", label: "navTrash", Icon: RecycleIcon },
] as const satisfies readonly {
  to: LinkProps["to"];
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];

export function NotesBulkMenu() {
  const { t } = useTranslation();
  const { isMobile } = useSidebar();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selection, setSelection] = useAtom(notesSelectionAtom);
  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const setOpenFolders = useSetAtom(openFoldersAtom);
  // A search shows only what it found, with every folder open.
  const isTreeHidden = Boolean(useAtomValue(notesSearchAtom));

  return (
    <>
      <DropdownMenu>
        <IconMenuTrigger
          label={t("notesBulkActions")}
          variant="ghost"
          className="size-7 text-muted-foreground"
        >
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent
          side={isMobile ? "bottom" : "right"}
          align={isMobile ? "end" : "start"}
          className="min-w-56"
        >
          <DropdownMenuItem
            disabled={isTreeHidden}
            onClick={() =>
              setOpenFolders(
                [...BUILT_IN_FOLDERS, ...folders].map(({ id }) => id),
              )
            }
          >
            <UnfoldVerticalIcon />
            {t("foldersExpandAll")}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={isTreeHidden}
            onClick={() => setOpenFolders([])}
          >
            <FoldVerticalIcon />
            {t("foldersCollapseAll")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsImportOpen(true)}>
            <DownloadIcon />
            {t("notesImport")}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={selection !== null}
            onClick={() => setSelection({ action: "export", ids: new Set() })}
          >
            <UploadIcon />
            {t("notesExport")}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={selection !== null}
            onClick={() => setSelection({ action: "delete", ids: new Set() })}
          >
            <Trash2Icon />
            {t("notesBulkDelete")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {PAGES.map(({ to, label, Icon }) => (
            <DropdownMenuItem
              key={to}
              render={
                <Link
                  to={to}
                  activeProps={{ className: "bg-muted font-medium" }}
                />
              }
            >
              <Icon />
              {t(label)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ImportNotesDialog
        open={isImportOpen}
        onClose={() => setIsImportOpen(false)}
      />
    </>
  );
}
