import { useTranslation } from "react-i18next";
import { StickyNotePlusIcon } from "lucide-react";

import { ButtonLink } from "~/components/buttons/button-link";
import { ButtonTooltip } from "~/components/buttons/button-tooltip";
import { SHORTCUT_LABELS } from "~/lib/keyboard";

export function NewNoteLink() {
  const { t } = useTranslation();

  return (
    <ButtonTooltip
      label={t("navNewNote")}
      shortcut={SHORTCUT_LABELS.newNote}
      render={
        <ButtonLink
          to="/note/new"
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
        />
      }
    >
      <StickyNotePlusIcon />
    </ButtonTooltip>
  );
}
