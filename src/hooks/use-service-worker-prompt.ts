import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";

import { toast } from "~/components/ui/toast";

export function useServiceWorkerPrompt() {
  const { t } = useTranslation();

  // Page loads are served network first, so until the page first comes back to the foreground it already is the newest
  // version. A worker found waiting before that is activated quietly; one found later means the page is outdated.
  const hasCheckedSinceLoad = useRef(false);
  const isUpdateAccepted = useRef(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    // Browsers only look for a new sw.js on navigation; an open tab or installed PWA would never see an update.
    // Check whenever the app comes back to the foreground instead of on a timer, which phones freeze in the background.
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        hasCheckedSinceLoad.current = true;
        if (navigator.onLine) registration.update();
      });
    },
    // Without this the plugin reloads the page whenever a new worker takes control, also one activated quietly or by
    // another tab, which interrupts whatever the user is doing. Only the update accepted here reloads.
    onNeedReload() {
      if (isUpdateAccepted.current) window.location.reload();
    },
    onNeedRefresh: () => setNeedRefresh(true),
    onOfflineReady: () => setOfflineReady(true),
    onRegisterError() {
      toast.add({
        type: "error",
        priority: "high",
        title: t("pwaRegisterFailed"),
        timeout: 0,
      });
    },
  });

  useEffect(() => {
    if (offlineReady) {
      toast.add({ type: "info", title: t("pwaOfflineReady") });
    }
  }, [offlineReady, t]);

  useEffect(() => {
    if (!needRefresh) return;
    if (!hasCheckedSinceLoad.current) {
      void updateServiceWorker(false);
      setNeedRefresh(false);
      return;
    }
    toast.add({
      type: "info",
      title: t("pwaUpdateAvailable"),
      timeout: 0,
      actionProps: {
        children: t("pwaUpdateRefresh"),
        async onClick() {
          isUpdateAccepted.current = true;
          // Another tab may have activated the worker already; then only the reload is left.
          const registration = await navigator.serviceWorker.getRegistration();
          if (registration?.waiting) await updateServiceWorker();
          else window.location.reload();
        },
      },
    });
  }, [needRefresh, setNeedRefresh, updateServiceWorker, t]);
}
