import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import {
  FolderIcon,
  MaximizeIcon,
  StickyNoteIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { findBuiltInFolder } from "~/components/notes/built-in-folders";
import { ItemIcon } from "~/components/notes/item-icon";
import { ButtonGroup } from "~/components/ui/button-group";

import { createMapLayout, type MapLayout, startMapView } from "../lib/map-view";
import { listNearIds, type MapNode, type NoteMap } from "../lib/note-map";

const ZOOM_STEP = 1.4;

const READABLE = "visible! scale-[calc(1/min(var(--map-zoom,1),1))]";

// A note with more links is bigger, up to a point.
const NOTE_SIZE = 36;
const SIZE_PER_LINK = 5;
const MAX_SIZED_LINKS = 6;

export function NoteMapView({ map }: { map: NoteMap }) {
  const { t } = useTranslation();
  const surfaceRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<MapLayout>(null);
  const viewRef = useRef<ReturnType<typeof startMapView>>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const canvas = canvasRef.current;
    if (!surface || !canvas) return;
    layoutRef.current ??= createMapLayout();
    const view = startMapView({
      surface,
      canvas,
      map,
      layout: layoutRef.current,
    });
    viewRef.current = view;
    return view.stop;
  }, [map]);

  const { nodes, edges } = map;
  const nearIds =
    activeId === null ? null : listNearIds({ edges, id: activeId });
  const linkCount = edges.filter(({ type }) => type === "link").length;
  const noteCount = nodes.filter(({ type }) => type === "note").length;

  return (
    <div className="relative min-h-0 grow">
      <section
        ref={surfaceRef}
        aria-label={t("navMap")}
        // Clipped and not hidden: the browser scrolls what is hidden to a link that gets the focus.
        className="absolute inset-0 cursor-grab touch-none overflow-clip select-none active:cursor-grabbing"
      >
        <div ref={canvasRef} className="absolute top-0 left-0 origin-top-left">
          <svg
            aria-hidden
            className="pointer-events-none absolute size-px overflow-visible"
          >
            {edges.map(({ id, type, sourceId, targetId }) => {
              const isActive = sourceId === activeId || targetId === activeId;
              return (
                <line
                  key={id}
                  className={cn(
                    "transition-[stroke,opacity]",
                    type === "folder"
                      ? "stroke-muted-foreground/40 [stroke-dasharray:3_5]"
                      : "stroke-muted-foreground stroke-[1.5]",
                    isActive && "stroke-foreground",
                    nearIds && !isActive && "opacity-20",
                  )}
                />
              );
            })}
          </svg>
          <ul>
            {nodes.map((node) => (
              <li
                key={node.id}
                data-map-node
                className={cn(
                  "absolute top-0 left-0 size-0 transition-opacity",
                  nearIds && !nearIds.has(node.id) && "opacity-20",
                  // Over the notes: from far away only folders have a title.
                  node.type === "folder" && "in-data-far:z-10",
                  node.id === activeId && "z-20!",
                )}
                onPointerEnter={() => setActiveId(node.id)}
                onPointerLeave={() => setActiveId(null)}
                onFocus={({ target }) => {
                  if (target.matches(":focus-visible")) setActiveId(node.id);
                }}
                onBlur={() => setActiveId(null)}
              >
                {/* Not the link itself: the style of a link inherits what others do not (`text-decoration`), so it would get a new one
                each time the item moves. With 300 notes that is 30 ms in a frame instead of 3. */}
                <div className="contents">
                  <MapNodeContent node={node} isActive={node.id === activeId} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* On the left: toasts show on the right. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center gap-3">
        <ButtonGroup className="pointer-events-auto shrink-0">
          <IconActionButton
            label={t("mapZoomOut")}
            onClick={() => viewRef.current?.zoomBy(1 / ZOOM_STEP)}
          >
            <ZoomOutIcon />
          </IconActionButton>
          <IconActionButton
            label={t("mapZoomIn")}
            onClick={() => viewRef.current?.zoomBy(ZOOM_STEP)}
          >
            <ZoomInIcon />
          </IconActionButton>
          <IconActionButton
            label={t("mapShowAll")}
            onClick={() => viewRef.current?.showAll()}
          >
            <MaximizeIcon />
          </IconActionButton>
        </ButtonGroup>
        <p className="text-xs text-muted-foreground">
          {linkCount > 0
            ? t("mapSummary", {
                notes: t("mapNotes", { count: noteCount }),
                links: t("mapLinks", { count: linkCount }),
              })
            : t("mapNoLinks")}
        </p>
      </div>
    </div>
  );
}

function MapNodeContent({
  node,
  isActive,
}: {
  node: MapNode;
  isActive: boolean;
}) {
  const { t } = useTranslation();

  if (node.type === "folder") {
    const builtInFolder = findBuiltInFolder(node.id);
    return (
      <div className="absolute flex size-7 -translate-1/2 items-center justify-center rounded-md bg-muted text-muted-foreground [&>svg]:size-4">
        <ItemIcon
          item={node.folder ?? { icon: null, color: null }}
          DefaultIcon={builtInFolder?.Icon ?? FolderIcon}
        />
        <NodeTitle
          isActive={isActive}
          className="text-muted-foreground in-data-far:scale-[calc(1/min(var(--map-zoom,1),1))]"
        >
          {builtInFolder ? t(builtInFolder.label) : node.folder?.name}
        </NodeTitle>
      </div>
    );
  }

  const size =
    NOTE_SIZE + Math.min(node.linkCount, MAX_SIZED_LINKS) * SIZE_PER_LINK;
  return (
    <Link
      to="/note/$noteId"
      params={{ noteId: node.id }}
      // The browser would drag the address.
      draggable={false}
      className="absolute flex -translate-1/2 items-center justify-center rounded-full border bg-card text-card-foreground shadow-sm outline-hidden transition-[border-color] [-webkit-touch-callout:none] hover:border-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-[45%]"
      style={{ width: size, height: size }}
    >
      <ItemIcon item={node.note} DefaultIcon={StickyNoteIcon} />
      <NodeTitle
        isActive={isActive}
        className="font-medium text-foreground in-data-far:invisible"
      >
        {node.note.title}
      </NodeTitle>
    </Link>
  );
}

function NodeTitle({
  isActive,
  className,
  children,
}: React.PropsWithChildren<{ isActive: boolean; className: string }>) {
  return (
    <span
      className={cn(
        "absolute top-full left-1/2 mt-1 line-clamp-2 w-max max-w-32 origin-top -translate-x-1/2 rounded-sm bg-background/80 text-center text-xs leading-tight",
        className,
        // Big enough to read, however far the map is zoomed out.
        isActive && READABLE,
      )}
    >
      {children}
    </span>
  );
}
