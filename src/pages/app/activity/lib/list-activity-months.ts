import { toActivityDate } from "~/lib/notes/activity-day";
import type { ActivityDay } from "~/schemas/notes/activity";
import type { Note } from "~/schemas/notes/notes";
import type { TrashedNote } from "~/schemas/notes/trash";

export type ActivityEntry = {
  note: Note;
  date: ActivityDay["date"];
  isInTrash: boolean;
};

export type ActivityMonth = {
  // As in "2026-12".
  month: string;
  seconds: number;
  created: ActivityEntry[];
  // Each note once, with the last day it was edited. The day it was created does not count.
  edited: ActivityEntry[];
  deleted: ActivityEntry[];
  // Worked on that month, and deleted for good since: nothing but the id is left.
  goneIds: Set<Note["id"]>;
};

// The months in which something was done with a note, the last one first, as are the notes in each.
export function listActivityMonths({
  days,
  notes,
  trashedNotes,
}: {
  days: readonly ActivityDay[];
  notes: readonly Note[];
  trashedNotes: readonly TrashedNote[];
}): ActivityMonth[] {
  const months = new Map<ActivityMonth["month"], ActivityMonth>();
  const getMonth = (date: ActivityDay["date"]) => {
    const month = date.slice(0, "yyyy-MM".length);
    const activityMonth = months.get(month) ?? {
      month,
      seconds: 0,
      created: [],
      edited: [],
      deleted: [],
      goneIds: new Set(),
    };
    months.set(month, activityMonth);
    return activityMonth;
  };

  const notesById = new Map(notes.map((note) => [note.id, note]));
  const trashedNotesById = new Map(trashedNotes.map((note) => [note.id, note]));

  for (const { date, noteIds, seconds } of days.toReversed()) {
    const month = getMonth(date);
    month.seconds += seconds;
    for (const id of noteIds.toReversed()) {
      const note = notesById.get(id) ?? trashedNotesById.get(id);
      if (!note) {
        month.goneIds.add(id);
        continue;
      }
      const entry = { note, date, isInTrash: !notesById.has(id) };
      if (toActivityDate(note.createdAt) === date) month.created.push(entry);
      else if (!month.edited.some((other) => other.note.id === id))
        month.edited.push(entry);
    }
  }
  for (const note of trashedNotes) {
    const date = toActivityDate(note.deletedAt);
    getMonth(date).deleted.push({ note, date, isInTrash: true });
  }

  return [...months.values()]
    .filter(
      ({ created, edited, deleted, goneIds }) =>
        created.length + edited.length + deleted.length + goneIds.size > 0,
    )
    .sort((a, b) => b.month.localeCompare(a.month));
}
