import { getDatabase, writeInTransaction } from "~/api/database";
import { createActivityDay, toActivityDate } from "~/lib/notes/activity-day";
import { type ActivityDay, activityDaySchema } from "~/schemas/notes/activity";

// The requests of the notes record which ones were worked on, in the transaction that writes the note.
export const activityApi = {
  // The days with any activity, the oldest first.
  list: async (): Promise<ActivityDay[]> =>
    activityDaySchema
      .array()
      .parse(await (await getDatabase()).getAll("activity")),

  // Adds to the time of today.
  addTime: (seconds: ActivityDay["seconds"]) =>
    writeInTransaction(["activity"], async (transaction) => {
      const store = transaction.objectStore("activity");
      const date = toActivityDate(new Date());
      const day = (await store.get(date)) ?? createActivityDay(date);
      await store.put(
        activityDaySchema.parse({ ...day, seconds: day.seconds + seconds }),
      );
    }),
};
