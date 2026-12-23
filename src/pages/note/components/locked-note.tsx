import { useEffect, useEffectEvent, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { LockIcon, LockOpenIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { confirmUser } from "~/lib/notes/note-lock";
import { deviceUnlockQueryOptions } from "~/queries/notes/note-lock";
import { passkeyIdAtom } from "~/store/atoms";

type LockedNoteProps = {
  // Asks without a click, for a note the user has just opened.
  isAskedAtOnce: boolean;
  onUnlock: () => void;
};

// In the place of the text of a locked note.
export function LockedNote({ isAskedAtOnce, onUnlock }: LockedNoteProps) {
  const { t } = useTranslation();
  const hasPasskey = useAtomValue(passkeyIdAtom) !== "";
  // Not suspense: the button works without it.
  const { data: canUnlock = false } = useQuery(deviceUnlockQueryOptions());
  const { mutate, isError } = useMutation({
    mutationFn: confirmUser,
    onSuccess: onUnlock,
  });
  const controllerRef = useRef<AbortController>(null);

  // A browser asks one thing at a time. The button is never disabled: a prompt can be hidden behind another window.
  const unlock = ({ isPasskeyGone = false } = {}) => {
    controllerRef.current?.abort();
    controllerRef.current = new AbortController();
    mutate({ isPasskeyGone, signal: controllerRef.current.signal });
  };

  const isAsking = isAskedAtOnce && canUnlock && hasPasskey;
  const unlockAtOnce = useEffectEvent(() => unlock());
  useEffect(() => {
    if (!isAsking) return;
    // Not right away: in development React runs an effect twice, which would ask twice.
    const timeout = setTimeout(unlockAtOnce);
    return () => clearTimeout(timeout);
  }, [isAsking]);
  useEffect(() => () => controllerRef.current?.abort(), []);

  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LockIcon />
        </EmptyMedia>
        <EmptyTitle>{t("noteLockedTitle")}</EmptyTitle>
        <EmptyDescription>{t("noteLockedDescription")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button autoFocus onClick={() => unlock()}>
          <LockOpenIcon data-icon="inline-start" />
          {t("noteUnlock")}
        </Button>
        <div role="status" className="text-muted-foreground">
          {isError && t("noteUnlockFailed")}
        </div>
        {isError && (
          <Button
            variant="outline"
            onClick={() => unlock({ isPasskeyGone: true })}
          >
            {t("noteUnlockNewPasskey")}
          </Button>
        )}
      </EmptyContent>
    </Empty>
  );
}
