import { useTranslation } from "react-i18next";
import { useSuspenseQueries } from "@tanstack/react-query";
import { WaypointsIcon } from "lucide-react";

import { AnimatedSuspense } from "~/components/feedback/animated-suspense";
import { SectionErrorBoundary } from "~/components/feedback/section-error-boundary";
import { PageHeader } from "~/components/route/page-header";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { Skeleton } from "~/components/ui/skeleton";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";

import { buildNoteMap } from "../lib/note-map";
import { NoteMapView } from "./note-map-view";

export function MapPage() {
  const { t } = useTranslation();

  return (
    <div className="flex h-[calc(var(--screen-height)-var(--twsa-inset-top)-var(--twsa-inset-bottom))] flex-col">
      <PageHeader title={t("navMap")} />
      <SectionErrorBoundary>
        <AnimatedSuspense
          fallback={<Skeleton aria-hidden className="m-4 grow rounded-xl" />}
        >
          <MapOfNotes />
        </AnimatedSuspense>
      </SectionErrorBoundary>
    </div>
  );
}

function MapOfNotes() {
  const { t } = useTranslation();
  const [{ data: notes }, { data: folders }] = useSuspenseQueries({
    queries: [notesQueryOptions(), foldersQueryOptions()],
  });
  const map = buildNoteMap({ folders, notes });

  if (notes.length === 0)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WaypointsIcon />
          </EmptyMedia>
          <EmptyTitle>{t("notesEmpty")}</EmptyTitle>
          <EmptyDescription>{t("mapEmpty")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return <NoteMapView map={map} />;
}
