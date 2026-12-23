import { useTranslation } from "react-i18next";

// In hours and minutes, as in "2h 5m".
export function useFormatDuration() {
  const { t } = useTranslation();

  return (seconds: number) => {
    const allMinutes = Math.floor(seconds / 60);
    const hours = Math.floor(allMinutes / 60);
    const minutes = allMinutes % 60;
    return hours > 0
      ? t("dashboardHours", { hours, minutes })
      : t("dashboardMinutes", { minutes });
  };
}
