import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";
import {
  addDays,
  eachWeekOfInterval,
  format,
  getDate,
  isAfter,
  parseISO,
  subWeeks,
} from "date-fns";
import type { ParseKeysWithoutVariables } from "i18next";

import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { createActivityDay, toActivityDate } from "~/lib/notes/activity-day";
import type { ActivityDay } from "~/schemas/notes/activity";

import { useFormatDuration } from "../hooks/use-format-duration";

type Measure = "notes" | "time";

const MEASURES = [
  { value: "notes", label: "dashboardMeasureNotes" },
  { value: "time", label: "dashboardMeasureTime" },
] as const satisfies readonly {
  value: Measure;
  label: ParseKeysWithoutVariables;
}[];

const getAmount = {
  notes: ({ noteIds }) => noteIds.length,
  time: ({ seconds }) => seconds,
} as const satisfies Record<Measure, (day: ActivityDay) => number>;

// From nothing to the most there was on one day.
const LEVELS = [
  "bg-muted",
  "bg-primary/25",
  "bg-primary/50",
  "bg-primary/75",
  "bg-primary",
] as const;

const PAST_WEEKS = 52;
const DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

const formatDate = (date: Date) => format(date, "dd MMM yyyy");

// The last year, a column per week and a row per day of the week, from Monday.
const listWeeks = (today: Date) =>
  eachWeekOfInterval(
    { start: subWeeks(today, PAST_WEEKS), end: today },
    { weekStartsOn: 1 },
  ).map((monday) => DAYS_OF_WEEK.map((index) => addDays(monday, index)));

export function ActivityChart({ days }: { days: readonly ActivityDay[] }) {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();
  const [measure, setMeasure] = useState<Measure>("notes");

  const today = new Date();
  const weeks = listWeeks(today);
  const firstDate = toActivityDate(weeks[0][0]);
  const shownDays = days.filter(({ date }) => date >= firstDate);
  const daysByDate = new Map(shownDays.map((day) => [day.date, day]));
  const mostInOneDay = Math.max(1, ...shownDays.map(getAmount[measure]));

  const getLevel = (day: ActivityDay) =>
    LEVELS[
      Math.min(
        LEVELS.length - 1,
        Math.ceil(
          (getAmount[measure](day) / mostInOneDay) * (LEVELS.length - 1),
        ),
      )
    ];
  const describeDay = (day: ActivityDay) =>
    t("dashboardDay", {
      date: formatDate(parseISO(day.date)),
      notes: t("dashboardDayNotes", { count: day.noteIds.length }),
      time: formatDuration(day.seconds),
    });

  const summary = {
    notes: t("dashboardNotesSummary", {
      count: new Set(shownDays.flatMap(({ noteIds }) => noteIds)).size,
    }),
    time: t("dashboardTimeSummary", {
      time: formatDuration(
        shownDays.reduce((sum, { seconds }) => sum + seconds, 0),
      ),
    }),
  }[measure];
  const firstTimedDay = days.find(({ seconds }) => seconds > 0);

  return (
    <section className="grid gap-2">
      <h2 className="px-4 text-sm font-medium text-muted-foreground">
        {t("dashboardActivity")}
      </h2>
      <div className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>{summary}</p>
          <ToggleGroup
            aria-label={t("dashboardMeasure")}
            variant="outline"
            size="sm"
            spacing={0}
            value={[measure]}
            onValueChange={([pressed]) => {
              // Nothing is pressed after a click on the current one, which stays.
              const picked = MEASURES.find(({ value }) => value === pressed);
              if (picked) setMeasure(picked.value);
            }}
          >
            {MEASURES.map(({ value, label }) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {t(label)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {/* Reversed, so a narrow screen starts at the end of the scroll, with the last weeks. */}
        <div className="flex flex-row-reverse overflow-x-auto">
          <div
            role="img"
            aria-label={summary}
            className="flex grow gap-0.5 text-xs leading-none text-muted-foreground"
          >
            <div className="flex w-7 shrink-0 flex-col gap-0.5 pt-4.5">
              {weeks[0].map((day, index) => (
                <span key={index} className="flex h-0 grow items-center">
                  {index % 2 === 0 && index < 6 && format(day, "EEE")}
                </span>
              ))}
            </div>
            {/* One tooltip for all the days. */}
            <Tooltip>
              {({ payload }) => (
                <>
                  {weeks.map((week, index) => {
                    const firstOfMonth = week.find((day) => getDate(day) === 1);
                    return (
                      <div
                        key={week[0].getTime()}
                        className="flex min-w-2.5 flex-1 flex-col gap-0.5"
                      >
                        <span className="h-4 w-0 whitespace-nowrap">
                          {/* The last column has no room for one. */}
                          {firstOfMonth &&
                            index < weeks.length - 1 &&
                            format(firstOfMonth, "MMM")}
                        </span>
                        {week.map((time) => {
                          const date = toActivityDate(time);
                          if (isAfter(time, today))
                            return (
                              <span key={date} className="aspect-square" />
                            );
                          const day =
                            daysByDate.get(date) ?? createActivityDay(date);
                          return (
                            <TooltipTrigger
                              key={date}
                              payload={describeDay(day)}
                              render={
                                <span
                                  className={cn(
                                    "aspect-square rounded-xs",
                                    getLevel(day),
                                  )}
                                />
                              }
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                  <TooltipContent>
                    {typeof payload === "string" && payload}
                  </TooltipContent>
                </>
              )}
            </Tooltip>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>
            {measure === "time" &&
              firstTimedDay &&
              t("dashboardTimeSince", {
                date: formatDate(parseISO(firstTimedDay.date)),
              })}
          </p>
          <div aria-hidden className="flex items-center gap-1">
            {t("dashboardLess")}
            {LEVELS.map((level) => (
              <span key={level} className={cn("size-2.5 rounded-xs", level)} />
            ))}
            {t("dashboardMore")}
          </div>
        </div>

        {shownDays.length > 0 && (
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-md text-muted-foreground">
              {t("dashboardTable")}
            </summary>
            <div className="mt-2 max-h-80 overflow-y-auto">
              <table className="w-full text-left tabular-nums">
                <thead className="text-muted-foreground">
                  <tr className="*:py-1 *:font-medium">
                    <th scope="col">{t("dashboardDate")}</th>
                    <th scope="col">{t("dashboardMeasureNotes")}</th>
                    <th scope="col">{t("dashboardMeasureTime")}</th>
                  </tr>
                </thead>
                <tbody>
                  {shownDays.toReversed().map(({ date, noteIds, seconds }) => (
                    <tr key={date} className="border-t *:py-1">
                      <td>{formatDate(parseISO(date))}</td>
                      <td>{noteIds.length}</td>
                      <td>{formatDuration(seconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
