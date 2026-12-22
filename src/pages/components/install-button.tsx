import { useTranslation } from "react-i18next";
import { useAtom, useAtomValue } from "jotai";
import { AppWindowMacIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import { installButtonAtom, installPromptAtom } from "~/store/atoms";

// Shown while the browser offers to install the app, which it stops doing once it is installed. The user can hide it in
// the settings.
export function InstallButton() {
  const { t } = useTranslation();
  const isInstallButtonOn = useAtomValue(installButtonAtom);
  const [installPrompt, setInstallPrompt] = useAtom(installPromptAtom);

  if (!installPrompt || !isInstallButtonOn) return null;

  return (
    <Button
      onClick={() => {
        void installPrompt.prompt();
        // A prompt can be shown only once, whatever the user answers.
        setInstallPrompt(null);
      }}
    >
      <AppWindowMacIcon data-icon="inline-start" />
      {t("pwaInstall")}
    </Button>
  );
}
