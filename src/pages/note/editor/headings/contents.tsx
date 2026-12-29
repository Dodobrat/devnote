import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { useAtomValue } from "jotai";
import {
  ListChevronsDownUpIcon,
  ListChevronsUpDownIcon,
  TableOfContentsIcon,
} from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { containedWidthAtom } from "~/store/atoms";

import type { Heading } from "./list-headings";
import { collapseAll, expandAll, goToHeading, type Outline } from "./sections";

type ContentsProps = { outline: Outline; className?: string };

// On a touch screen the focus would open the keyboard, over the section to read.
const canFocusText = () => !window.matchMedia("(pointer: coarse)").matches;

const getIndent = ({ outline: { headings } }: ContentsProps, level: number) =>
  level - Math.min(...headings.map((heading) => heading.level));

// The headings in a card beside the text, which leaves room for it (`--text-padding-end`). It is over the box that scrolls the text, so
// the scrollbar of that stays at the edge of the screen, and has a scroll of its own.
export function ContentsPanel({ outline, className }: ContentsProps) {
  const { t } = useTranslation();
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const { view, headings, current, canCollapse, isCollapsed } = outline;

  const goTo = (heading: Heading) => {
    goToHeading(view, heading);
    if (canFocusText()) view.focus();
  };

  return (
    // Laid out as the toolbar, so the box in it is as wide as the text, and the card is right after that.
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-10 scrollbar-gutter-stable overflow-hidden ps-(--text-padding-start) pe-(--text-padding-end) pb-4 font-mono",
        className,
      )}
    >
      <div
        className={cn(
          "relative mx-auto h-full max-w-full transition-[max-width]",
          isContainedWidth && "max-w-[80ch]",
        )}
      >
        <nav
          aria-label={t("contentsTitle")}
          className="pointer-events-auto absolute top-0 left-full ml-4 flex max-h-full w-60 flex-col gap-1 rounded-lg border bg-popover p-1 font-sans text-sm text-popover-foreground shadow-md"
        >
          <div className="flex h-8 shrink-0 items-center justify-between pl-3 text-muted-foreground">
            <span className="font-medium">{t("contentsTitle")}</span>
            {canCollapse && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => (isCollapsed ? expandAll : collapseAll)(view)}
              >
                {t(isCollapsed ? "contentsExpandAll" : "contentsCollapseAll")}
              </Button>
            )}
          </div>
          <ul className="min-h-0 overflow-y-auto overscroll-contain">
            {headings.map((heading, index) => (
              <li key={index}>
                <button
                  type="button"
                  aria-current={heading === current}
                  title={heading.text}
                  className="block w-full cursor-pointer truncate rounded-r-md border-l-2 py-1 pr-2 pl-[calc(0.75rem+var(--indent)*0.75rem)] text-left text-muted-foreground outline-hidden hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground aria-current:border-primary aria-current:font-medium aria-current:text-foreground"
                  style={
                    {
                      "--indent": getIndent({ outline }, heading.level),
                    } as React.CSSProperties
                  }
                  // A long list follows the text.
                  ref={
                    heading === current
                      ? (button) => button?.scrollIntoView({ block: "nearest" })
                      : undefined
                  }
                  onClick={() => goTo(heading)}
                >
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

// The same in a menu, where they have no room beside the text.
export function ContentsMenu({ outline, className }: ContentsProps) {
  const { t } = useTranslation();
  const { view, headings, current, canCollapse, isCollapsed } = outline;

  return (
    <DropdownMenu>
      <IconMenuTrigger label={t("contentsTitle")} className={className}>
        <TableOfContentsIcon />
      </IconMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-72"
        finalFocus={() => !canFocusText() || view.contentDOM}
      >
        {canCollapse && (
          <>
            <DropdownMenuItem
              onClick={() => (isCollapsed ? expandAll : collapseAll)(view)}
            >
              {isCollapsed ? (
                <ListChevronsUpDownIcon />
              ) : (
                <ListChevronsDownUpIcon />
              )}
              {t(isCollapsed ? "contentsExpandAll" : "contentsCollapseAll")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("contentsTitle")}</DropdownMenuLabel>
          {headings.map((heading, index) => (
            <DropdownMenuItem
              key={index}
              aria-current={heading === current}
              className="pl-[calc(0.5rem+var(--indent)*0.75rem)] aria-current:font-medium"
              style={
                {
                  "--indent": getIndent({ outline }, heading.level),
                } as React.CSSProperties
              }
              onClick={() => goToHeading(view, heading)}
            >
              <span className="truncate">{heading.text}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
