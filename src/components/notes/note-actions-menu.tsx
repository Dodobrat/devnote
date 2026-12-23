import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { EllipsisVerticalIcon } from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { useNoteActions } from "~/hooks/notes/use-note-actions";
import type { Note } from "~/schemas/notes/notes";

import { NoteDetails } from "./note-details";
import { type NoteDialog, NoteDialogs } from "./note-dialogs";

type NoteActionsMenuProps = {
  note: Note;
} & Pick<
  React.ComponentProps<typeof IconMenuTrigger>,
  "variant" | "className"
> &
  Pick<React.ComponentProps<typeof DropdownMenuContent>, "side" | "align">;

export function NoteActionsMenu({
  note,
  side,
  align,
  variant = "ghost",
  className,
}: NoteActionsMenuProps) {
  const { t } = useTranslation();
  const [openDialog, setOpenDialog] = useState<NoteDialog | null>(null);
  const actionGroups = useNoteActions({ note, onOpenDialog: setOpenDialog });

  return (
    <>
      <DropdownMenu>
        <IconMenuTrigger
          label={t("noteActions")}
          variant={variant}
          className={className}
        >
          <EllipsisVerticalIcon />
        </IconMenuTrigger>
        <DropdownMenuContent
          side={side}
          align={align}
          className="max-w-sm min-w-56"
        >
          <NoteDetails note={note} />
          {actionGroups.map((actions, index) => (
            <Fragment key={index}>
              <DropdownMenuSeparator />
              {actions.map(({ label, Icon, run, isDestructive }) => (
                <DropdownMenuItem
                  key={label}
                  variant={isDestructive ? "destructive" : "default"}
                  onClick={run}
                >
                  <Icon />
                  {label}
                </DropdownMenuItem>
              ))}
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <NoteDialogs
        note={note}
        openDialog={openDialog}
        onClose={() => setOpenDialog(null)}
      />
    </>
  );
}
