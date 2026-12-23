import { useTranslation } from "react-i18next";
import { StickyNotePlusIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { TooltipShortcut } from "~/components/shortcuts/tooltip-shortcut";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { SHORTCUT_LABELS } from "~/lib/keyboard";

export function NewNoteLink() {
  const { t } = useTranslation();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ButtonLink
            to="/note/new"
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground"
            aria-label={t("navNewNote")}
          />
        }
      >
        <StickyNotePlusIcon />
      </TooltipTrigger>
      <TooltipContent>
        {t("navNewNote")}
        <TooltipShortcut>{SHORTCUT_LABELS.newNote}</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}
