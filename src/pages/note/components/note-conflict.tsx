import { useTranslation } from "react-i18next";
import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

// Two windows have changed the note, and only one text can stay.
export function NoteConflict({ onShowOther }: { onShowOther: () => void }) {
  const { t } = useTranslation();

  return (
    <Alert>
      <TriangleAlertIcon />
      <AlertTitle>{t("noteConflictTitle")}</AlertTitle>
      <AlertDescription>
        <p>{t("noteConflictDescription")}</p>
        <Button
          variant="outline"
          size="sm"
          className="text-foreground"
          onClick={onShowOther}
        >
          {t("noteConflictShowOther")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
