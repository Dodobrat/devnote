import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";

// Under a list that is not shown in full: asks for more of it once scrolled to. Give it a `key` that changes with the length
// of the list, so it is checked again when what was added did not fill the screen.
export function LoadMoreNotes({ onReached }: { onReached: () => void }) {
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
