import { useTranslation } from "react-i18next";
import { StickyNotePlusIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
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
        <kbd className="font-sans opacity-70">{SHORTCUT_LABELS.newNote}</kbd>
      </TooltipContent>
    </Tooltip>
  );
}
