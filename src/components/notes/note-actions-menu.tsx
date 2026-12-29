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
  // `undefined` until the first one opens. Every note in the sidebar has this menu, so what only an open one needs is not there
  // before. With 300 notes, a page load ran 500 ms of scripts with the actions and dialogs of each, and 240 ms without.
  const [openDialog, setOpenDialog] = useState<NoteDialog | null>();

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
          <NoteActionItems note={note} onOpenDialog={setOpenDialog} />
        </DropdownMenuContent>
      </DropdownMenu>
      {openDialog !== undefined && (
        <NoteDialogs
          note={note}
          openDialog={openDialog}
          onClose={() => setOpenDialog(null)}
        />
      )}
    </>
  );
}

function NoteActionItems(props: Parameters<typeof useNoteActions>[0]) {
  const actionGroups = useNoteActions(props);

  return actionGroups.map((actions, index) => (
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
  ));
}
