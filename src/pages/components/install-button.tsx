import { useTranslation } from "react-i18next";
import { useAtomValue, useSetAtom } from "jotai";
import { AppWindowMacIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  installButtonAtom,
  installPromptAtom,
  showInstallPromptAtom,
} from "~/store/atoms";

// Shown while the browser offers to install the app, which it stops doing once it is installed. The user can hide it in
// the settings.
export function InstallButton() {
  const { t } = useTranslation();
  const isInstallButtonOn = useAtomValue(installButtonAtom);
  const installPrompt = useAtomValue(installPromptAtom);
  const showInstallPrompt = useSetAtom(showInstallPromptAtom);

  if (!installPrompt || !isInstallButtonOn) return null;

  return (
    <Button onClick={() => showInstallPrompt()}>
      <AppWindowMacIcon data-icon="inline-start" />
      {t("pwaInstall")}
    </Button>
  );
}
