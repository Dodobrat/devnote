import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAtom, useAtomValue } from "jotai";

import { SidebarRail, useSidebar } from "~/components/ui/sidebar";
import { SIDEBAR_MAX_WIDTH, SIDEBAR_MIN_WIDTH } from "~/constants/sidebar";
import { isKey } from "~/lib/keyboard";
import { sidebarSideAtom, sidebarWidthAtom } from "~/store/atoms";

const KEY_STEP_REM = 1;
// A click moves the pointer a little too.
const DRAG_THRESHOLD_PX = 4;

const pxToRem = (px: number) =>
  px / parseFloat(getComputedStyle(document.documentElement).fontSize);

// Not the stored width: on a small screen the sidebar is narrower than that.
const getShownWidth = (rail: HTMLElement) =>
  pxToRem(
    rail.closest("[data-slot=sidebar-container]")?.getBoundingClientRect()
      .width ?? 0,
  );

// The edge of the sidebar: a drag or the arrow keys resize it, a click or Enter closes and opens it.
export function SidebarResizeRail() {
  const { t } = useTranslation();
  const { open, toggleSidebar } = useSidebar();
  const side = useAtomValue(sidebarSideAtom);
  const [width, setWidth] = useAtom(sidebarWidthAtom);
  const dragRef = useRef<{
    startX: number;
    startWidth: number;
    hasMoved: boolean;
  }>(null);

  // To the right is wider for a sidebar on the left, and narrower for one on the right.
  const direction = side === "left" ? 1 : -1;
  const resize = (newWidth: number) =>
    setWidth(
      Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, newWidth)),
    );

  return (
    <SidebarRail
      role="separator"
      aria-orientation="vertical"
      aria-label={t("sidebarResize")}
      aria-valuemin={0}
      aria-valuemax={SIDEBAR_MAX_WIDTH}
      aria-valuenow={open ? width : 0}
      title={t("sidebarResize")}
      tabIndex={0}
      className="touch-none outline-hidden focus-visible:after:bg-sidebar-ring active:after:bg-sidebar-ring in-data-[side=left]:cursor-col-resize in-data-[side=right]:cursor-col-resize"
      onPointerDown={(event) => {
        dragRef.current = null;
        if (!open || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
          startX: event.clientX,
          startWidth: getShownWidth(event.currentTarget),
          hasMoved: false,
        };
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId))
          return;
        const distance = event.clientX - drag.startX;
        if (Math.abs(distance) >= DRAG_THRESHOLD_PX) drag.hasMoved = true;
        if (drag.hasMoved)
          resize(drag.startWidth + pxToRem(distance) * direction);
      }}
      onClick={(event) => {
        // The end of a drag is a click as well. One from the keyboard has no `detail`.
        if (event.detail > 0 && dragRef.current?.hasMoved) return;
        toggleSidebar();
      }}
      onKeyDown={(event) => {
        const step = isKey(event, "ArrowLeft")
          ? -1
          : isKey(event, "ArrowRight")
            ? 1
            : 0;
        if (!step || !open) return;
        event.preventDefault();
        resize(
          getShownWidth(event.currentTarget) + step * KEY_STEP_REM * direction,
        );
      }}
    />
  );
}
