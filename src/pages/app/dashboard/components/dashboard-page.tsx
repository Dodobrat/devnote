import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";

import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { Skeleton } from "~/components/ui/skeleton";
import { toActivityDate } from "~/lib/notes/activity-day";
import { activityQueryOptions } from "~/queries/notes/activity";
import { notesQueryOptions } from "~/queries/notes/notes";

import { useFormatDuration } from "../hooks/use-format-duration";
import { ActivityChart } from "./activity-chart";

export function DashboardPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader title={t("navDashboard")} />
      <PageContent>
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<StatisticsSkeleton />}>
            <Statistics />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </PageContent>
    </>
  );
}

// Without the marks of markdown that stand alone, such as those of a list.
const countWords = (text: string) =>
  text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu)?.length ?? 0;

function Statistics() {
  const { t, i18n } = useTranslation();
  const formatDuration = useFormatDuration();
  const { data: notes } = useSuspenseQuery(notesQueryOptions());
  const { data: days } = useSuspenseQuery(activityQueryOptions());

  const todayDate = toActivityDate(new Date());
  const secondsToday =
    days.find(({ date }) => date === todayDate)?.seconds ?? 0;
  const allSeconds = days.reduce((sum, { seconds }) => sum + seconds, 0);
  const wordCount = notes.reduce((sum, { note }) => sum + countWords(note), 0);

  return (
    <div className="grid gap-8">
      <dl className="grid grid-cols-2 gap-4 @lg:grid-cols-4">
        <Statistic label={t("dashboardNotes")}>
          {notes.length.toLocaleString(i18n.language)}
        </Statistic>
        <Statistic label={t("dashboardWords")}>
          {wordCount.toLocaleString(i18n.language)}
        </Statistic>
        <Statistic label={t("dashboardTimeToday")}>
          {formatDuration(secondsToday)}
        </Statistic>
        <Statistic label={t("dashboardTimeTotal")}>
          {formatDuration(allSeconds)}
        </Statistic>
      </dl>
      <ActivityChart days={days} />
    </div>
  );
}

function Statistic({
  label,
  children,
}: React.PropsWithChildren<{ label: string }>) {
  return (
    <div className="grid gap-1 rounded-xl border bg-card p-4 text-card-foreground">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold">{children}</dd>
    </div>
  );
}

function StatisticsSkeleton() {
  return (
    <div aria-hidden className="grid gap-8">
      <div className="grid grid-cols-2 gap-4 @lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-23 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}
