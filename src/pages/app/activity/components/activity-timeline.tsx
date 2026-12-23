import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import {
  type LucideIcon,
  PencilIcon,
  PlusIcon,
  StickyNoteIcon,
  Trash2Icon,
} from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import { Button } from "~/components/ui/button";

import { useFormatDuration } from "../hooks/use-format-duration";
import type { ActivityEntry, ActivityMonth } from "../lib/list-activity-months";

const MONTHS_PER_PAGE = 3;
// The rest of a long list opens with a click, so a busy month does not hide the ones before it.
const SHOWN_ENTRIES = 5;

export function ActivityTimeline({
  months,
}: {
  months: readonly ActivityMonth[];
}) {
  const { t } = useTranslation();
  const [monthCount, setMonthCount] = useState(MONTHS_PER_PAGE);

  if (months.length === 0)
    return (
      <p className="text-center text-sm text-muted-foreground">
        {t("activityEmpty")}
      </p>
    );
  return (
    <div className="grid grid-cols-1 gap-6">
      {months.slice(0, monthCount).map((month) => (
        <TimelineMonth key={month.month} month={month} />
      ))}
      {months.length > monthCount && (
        <Button
          variant="outline"
          onClick={() => setMonthCount(monthCount + MONTHS_PER_PAGE)}
        >
          {t("activityShowMore")}
        </Button>
      )}
    </div>
  );
}

function TimelineMonth({
  month: { month, seconds, created, edited, deleted, goneIds },
}: {
  month: ActivityMonth;
}) {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();

  return (
    <section>
      <div className="mb-4 flex items-center gap-3 text-sm">
        <h2 className="font-medium">{format(parseISO(month), "MMMM yyyy")}</h2>
        <div className="h-px grow bg-border" />
        {seconds > 0 && (
          <p className="text-muted-foreground">
            {t("activityMonthTime", { time: formatDuration(seconds) })}
          </p>
        )}
      </div>
      <ul>
        {created.length > 0 && (
          <TimelineItem
            Icon={PlusIcon}
            title={t("activityCreated", { count: created.length })}
            entries={created}
          />
        )}
        {edited.length > 0 && (
          <TimelineItem
            Icon={PencilIcon}
            title={t("activityEdited", { count: edited.length })}
            entries={edited}
          />
        )}
        {deleted.length > 0 && (
          <TimelineItem
            Icon={Trash2Icon}
            title={t("activityDeleted", { count: deleted.length })}
            entries={deleted}
          />
        )}
        {goneIds.size > 0 && (
          <TimelineItem
            Icon={Trash2Icon}
            title={t("activityGone", { count: goneIds.size })}
          />
        )}
      </ul>
    </section>
  );
}

function TimelineItem({
  Icon,
  title,
  entries = [],
}: {
  Icon: LucideIcon;
  title: string;
  entries?: readonly ActivityEntry[];
}) {
  const { t } = useTranslation();
  const hiddenEntries = entries.slice(SHOWN_ENTRIES);

  return (
    // The line goes from the icon to the next one.
    <li className="relative flex gap-3 pb-6 before:absolute before:top-8 before:bottom-0 before:left-4 before:w-px before:bg-border last:pb-0 last:before:hidden">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <div className="grid min-w-0 grow grid-cols-1 gap-2 pt-1.5 text-sm">
        <h3>{title}</h3>
        {entries.length > 0 && (
          <EntryList entries={entries.slice(0, SHOWN_ENTRIES)} />
        )}
        {hiddenEntries.length > 0 && (
          <details>
            <summary className="w-fit cursor-pointer rounded-md text-muted-foreground">
              {t("activityMoreNotes", { count: hiddenEntries.length })}
            </summary>
            <div className="mt-2">
              <EntryList entries={hiddenEntries} />
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

function EntryList({ entries }: { entries: readonly ActivityEntry[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2">
      {entries.map(({ note, date, isInTrash }) => (
        <li
          key={note.id}
          className="flex items-center gap-2 text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0"
        >
          <ItemIcon item={note} DefaultIcon={StickyNoteIcon} />
          {isInTrash ? (
            <s className="min-w-0 grow truncate" title={note.title}>
              {note.title}
            </s>
          ) : (
            <div className="flex min-w-0 grow">
              <Link
                to="/note/$noteId"
                params={{ noteId: note.id }}
                className="truncate rounded-sm text-foreground underline-offset-4 hover:underline"
                title={note.title}
              >
                {note.title}
              </Link>
            </div>
          )}
          <time dateTime={date} className="shrink-0 text-xs tabular-nums">
            {format(parseISO(date), "dd MMM")}
          </time>
        </li>
      ))}
    </ul>
  );
}
