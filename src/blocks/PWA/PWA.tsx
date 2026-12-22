import { useEffect, useRef, useState } from "react";
import { AppWindowMacIcon } from "lucide-react";
import { toast } from "sonner";
import { useRegisterSW } from "virtual:pwa-register/react";

import { Button } from "~/components/ui";
import { useMediaQuery } from "~/hooks";

// `beforeinstallprompt` fires during page load, but the button may mount much later (on mobile, once the sidebar opens)
let pendingInstallPrompt: BeforeInstallPromptEvent | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pendingInstallPrompt = e;
});

export function InstallButton() {
  const [deferred, setDeferred] = useState(() => pendingInstallPrompt);
  const [isInstalled, setIsInstalled] = useState(false);

  const isDisplayStandalone = useMediaQuery("(display-mode: standalone)");

  useEffect(() => {
    const controller = new AbortController();

    window.addEventListener(
      "beforeinstallprompt",
      (e) => {
        e.preventDefault();
        setDeferred(e);
      },
      { signal: controller.signal },
    );

    window.addEventListener(
      "appinstalled",
      () => {
        setIsInstalled(true);
      },
      { signal: controller.signal },
    );

    return () => {
      controller.abort();
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferred) return;

    deferred.prompt();

    const { outcome } = await deferred.userChoice;

    if (outcome === "accepted") {
      console.log("User accepted the install prompt");
    }

    if (outcome === "dismissed") {
      console.log("User dismissed the install prompt");
    }

    pendingInstallPrompt = undefined;
    setDeferred(undefined);
  };

  if (!deferred || isInstalled || isDisplayStandalone) return null;

  return (
    <Button onClick={handleInstallClick}>
      <AppWindowMacIcon aria-hidden />
      <span>Install the App</span>
    </Button>
  );
}

export function useServiceWorkerPrompt() {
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
      toast.error("Failed to register service worker", { duration: Infinity });
    },
  });

  useEffect(() => {
    if (offlineReady) {
      toast.info("App is offline ready");
    }
  }, [offlineReady]);

  useEffect(() => {
    if (!needRefresh) return;
    if (!hasCheckedSinceLoad.current) {
      void updateServiceWorker(false);
      setNeedRefresh(false);
      return;
    }
    toast.info("New version available", {
      duration: Infinity,
      action: {
        label: "Refresh",
        async onClick() {
          isUpdateAccepted.current = true;
          // Another tab may have activated the worker already; then only the reload is left.
          const registration = await navigator.serviceWorker.getRegistration();
          if (registration?.waiting) await updateServiceWorker();
          else window.location.reload();
        },
      },
    });
  }, [needRefresh, setNeedRefresh, updateServiceWorker]);
}
