import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAtom } from "jotai";
import {
  DownloadIcon,
  EllipsisVerticalIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";

import { IconMenuTrigger } from "~/components/icon-menu-trigger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "~/components/ui/dropdown-menu";
import { useSidebar } from "~/components/ui/sidebar";
import { notesSelectionAtom } from "~/store/atoms";

import { ImportNotesDialog } from "./import-notes-dialog";

export function NotesBulkMenu() {
  const { t } = useTranslation();
  const { isMobile } = useSidebar();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selection, setSelection] = useAtom(notesSelectionAtom);

  return (
    <>
      <DropdownMenu>
        <IconMenuTrigger label={t("notesBulkActions")}>
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent
          side={isMobile ? "bottom" : "right"}
          align={isMobile ? "end" : "start"}
          className="min-w-56"
        >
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
        </DropdownMenuContent>
      </DropdownMenu>

      <ImportNotesDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
    </>
  );
}
