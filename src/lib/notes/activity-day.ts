import { format } from "date-fns";

import type { ActivityDay } from "~/schemas/notes/activity";

export function toActivityDate(date: Date): ActivityDay["date"] {
  return format(date, "yyyy-MM-dd");
}

export function createActivityDay(date: ActivityDay["date"]): ActivityDay {
  return { date, noteIds: [], seconds: 0 };
}
