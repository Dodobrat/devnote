import type { ParseKeys } from "i18next";
import { z } from "zod";

export function zodI18nKey(key: ParseKeys): string {
  return key;
}

z.config({
  customError: (issue) => {
    if (issue.code === "too_small" && issue.minimum === 1) {
      return zodI18nKey("fieldRequired");
    }
  },
});
