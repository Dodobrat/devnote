import { useTranslation } from "react-i18next";
import { useSuspenseQueries } from "@tanstack/react-query";

import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { PageContent } from "~/components/route/page-content";
import { PageHeader } from "~/components/route/page-header";
import { Skeleton } from "~/components/ui/skeleton";
import { activityQueryOptions } from "~/queries/notes/activity";
import { notesQueryOptions } from "~/queries/notes/notes";
import { trashQueryOptions } from "~/queries/notes/trash";

import { listActivityMonths } from "../lib/list-activity-months";
import { ActivityChart } from "./activity-chart";
import { ActivityTimeline } from "./activity-timeline";

export function ActivityPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader title={t("navActivity")} />
      <PageContent>
        <SectionErrorBoundary>
          <AnimatedSuspense fallback={<ActivityOverviewSkeleton />}>
            <ActivityOverview />
          </AnimatedSuspense>
        </SectionErrorBoundary>
      </PageContent>
    </>
  );
}

function ActivityOverview() {
  const [{ data: days }, { data: notes }, { data: trashedNotes }] =
    useSuspenseQueries({
      queries: [
        activityQueryOptions(),
        notesQueryOptions(),
        trashQueryOptions(),
      ],
    });

  return (
    <div className="grid grid-cols-1 gap-8">
      <ActivityChart days={days} />
      <ActivityTimeline
        months={listActivityMonths({ days, notes, trashedNotes })}
      />
    </div>
  );
}

function ActivityOverviewSkeleton() {
  return (
    <div aria-hidden className="grid gap-8">
      <Skeleton className="h-56 rounded-xl" />
      <div className="grid gap-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
  );
}
