import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { toast } from "~/components/ui/toast";

export function useConnectivityToasts() {
  const { t } = useTranslation();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const showState = () =>
      toast.add({
        // One toast for both: the newer state replaces the older one.
        id: "connectivity",
        type: navigator.onLine ? "success" : "warning",
        title: t(
          navigator.onLine ? "connectivityOnline" : "connectivityOffline",
        ),
      });
    window.addEventListener("online", showState, { signal });
    window.addEventListener("offline", showState, { signal });
    return () => controller.abort();
  }, [t]);
}
