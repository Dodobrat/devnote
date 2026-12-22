import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { toast } from "~/components/ui/toast";

// One toast for both: the newer state replaces the older one.
const CONNECTIVITY_TOAST_ID = "connectivity";

export function useConnectivityToasts() {
  const { t } = useTranslation();

  useEffect(() => {
    const controller = new AbortController();

    window.addEventListener(
      "online",
      () =>
        toast.add({
          id: CONNECTIVITY_TOAST_ID,
          type: "success",
          title: t("connectivityOnline"),
        }),
      { signal: controller.signal },
    );

    window.addEventListener(
      "offline",
      () =>
        toast.add({
          id: CONNECTIVITY_TOAST_ID,
          type: "warning",
          title: t("connectivityOffline"),
        }),
      { signal: controller.signal },
    );

    return () => controller.abort();
  }, [t]);
}
