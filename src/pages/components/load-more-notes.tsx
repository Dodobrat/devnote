import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { UseSuspenseInfiniteQueryResult } from "@tanstack/react-query";

type LoadMoreNotesProps = {
  query: Pick<
    UseSuspenseInfiniteQueryResult,
    "hasNextPage" | "isFetching" | "fetchNextPage"
  >;
};

// Under a list: loads its next page once scrolled to. It leaves while a page loads, so it comes back, and is checked
// again, when that page did not fill the screen.
export function LoadMoreNotes({ query }: LoadMoreNotesProps) {
  if (!query.hasNextPage || query.isFetching) return null;
  return <LoadMoreTrigger onReached={() => void query.fetchNextPage()} />;
}

function LoadMoreTrigger({ onReached }: { onReached: () => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLParagraphElement>(null);
  const handleReached = useEffectEvent(onReached);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) handleReached();
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <p ref={ref} className="px-2 text-xs text-muted-foreground">
      {t("notesLoadingMore")}
    </p>
  );
}
