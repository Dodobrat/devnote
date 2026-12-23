import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { getShortcutLabel } from "~/lib/keyboard";

import { FORMATTING, type FormattingAction } from "../formatting/formatting";
import { HEADING_LEVELS, type HeadingLevel } from "../formatting/line-formats";
import type { EditorToolbar } from "./editor-toolbar";

// As the headings are in the text (`styles/code-editor.css`).
const HEADING_CLASSES = {
  1: "text-4xl/tight font-bold",
  2: "text-2xl/tight font-bold",
  3: "text-xl/tight font-bold",
  4: "text-base/tight font-bold",
  5: "text-base/tight",
  6: "text-base/tight",
} as const satisfies Record<HeadingLevel, string>;

// Plain text or one of the headings.
export function TextStyleMenu({
  view,
  activeFormats,
  onRun,
}: Pick<
  React.ComponentProps<typeof EditorToolbar>,
  "view" | "activeFormats"
> & { onRun: (action: FormattingAction) => void }) {
  const { t } = useTranslation();
  const activeLevel = HEADING_LEVELS.find((level) =>
    activeFormats.includes(`heading${level}`),
  );
  const getLabel = (level: (typeof HEADING_LEVELS)[number] | undefined) =>
    level ? t("formatHeading", { level }) : t("formatText");

  return (
    <DropdownMenu>
      <Toolbar.Button
        render={
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="w-28 justify-between"
                aria-label={t("formatTextStyle", {
                  style: getLabel(activeLevel),
                })}
              />
            }
          />
        }
      >
        {getLabel(activeLevel)}
        <ChevronDownIcon />
      </Toolbar.Button>
      <DropdownMenuContent className="w-88" finalFocus={() => view?.contentDOM}>
        <DropdownMenuRadioGroup value={activeLevel ?? 0}>
          {[undefined, ...HEADING_LEVELS].map((level) => {
            const action = level ? (`heading${level}` as const) : "text";
            return (
              <DropdownMenuRadioItem
                key={action}
                value={level ?? 0}
                closeOnClick
                // Picking the heading it is would turn it off.
                onClick={() => level !== activeLevel && onRun(action)}
              >
                <span
                  className={cn(
                    "font-mono",
                    level ? HEADING_CLASSES[level] : "text-base/tight",
                  )}
                >
                  {getLabel(level)}
                </span>
                <DropdownMenuShortcut className="tracking-normal">
                  {getShortcutLabel(FORMATTING[action].key)}
                </DropdownMenuShortcut>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
