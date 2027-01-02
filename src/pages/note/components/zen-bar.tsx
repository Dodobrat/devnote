import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useAtomValue } from "jotai";
import { Minimize2Icon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { containedWidthAtom } from "~/store/atoms";

type ZenBarProps = {
  title: string;
  actions: React.ReactNode;
  // Of the element the editor puts its toolbar in.
  toolbarRef: React.RefCallback<HTMLElement>;
  onLeave: () => void;
};

// Takes the place of the bar of a note in zen mode.
export function ZenBar({ title, actions, toolbarRef, onLeave }: ZenBarProps) {
  const { t } = useTranslation();
  const isContainedWidth = useAtomValue(containedWidthAtom);

  return (
    // The same padding and scrollbar gutter as the text has. What is over the text is room for the hints of the toolbar.
    <div className="pointer-events-none relative z-10 -mb-4 flex shrink-0 scrollbar-gutter-stable items-center gap-0.5 overflow-hidden px-4 pt-1 pb-4 text-muted-foreground *:pointer-events-auto">
      <h1 className="sr-only">{title}</h1>
      {/* Starts where the text does, less the space before the first label. The font is for `ch`. */}
      <div
        ref={toolbarRef}
        className={cn(
          "-ms-2.75 min-w-0 font-mono transition-[margin]",
          isContainedWidth &&
            "ms-[calc(max(0px,(100%-80ch)/2)-(--spacing(2.75)))]",
        )}
      />
      {/* As large as the buttons of the toolbar. */}
      <div className="ms-auto flex gap-0.5 *:size-8">
        {actions}
        <IconActionButton
          label={t("editorZenModeLeave")}
          shortcut={SHORTCUT_LABELS.zenMode}
          variant="ghost"
          onClick={onLeave}
        >
          <Minimize2Icon />
        </IconActionButton>
      </div>
    </div>
  );
}
