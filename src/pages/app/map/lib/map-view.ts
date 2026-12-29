import { isKey } from "~/lib/keyboard";

import {
  createStartPoint,
  type MapPoint,
  type MapSpring,
  moveMapPoints,
} from "./map-layout";
import type { MapEdge, NoteMap } from "./note-map";

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 2.5;
// Below this the titles of the notes are too small to read, and only the folders have one.
const FAR_ZOOM = 0.5;
// How much the zoom changes before the titles that stay readable get another size.
const ZOOM_RATIO = 1.05;

// How much of the heat is left after a step, and when the map stands still. All steps of the opening are done before it shows, so
// there are fewer: with 1000 notes one takes 2 ms.
const HEAT_KEPT = 0.98;
const OPENING_HEAT_KEPT = 0.96;
const MIN_HEAT = 0.005;
// A bit less than a frame of a screen with 60 of them in a second, or some would have no step.
const STEP_MS = 15;
const MAX_STEPS_PER_FRAME = 4;
// Enough for the others to make room for what is dragged, or for a new note.
const LOW_HEAT = 0.3;

const EDGE_LENGTHS = {
  link: 140,
  folder: 100,
} as const satisfies Record<MapEdge["type"], number>;

// Around the middle of a node: its title is below it.
const NODE_ROOM = { x: 80, top: 40, bottom: 70 } as const;

const UNFOLD_MS = 900;

// A pointer that moves less than this is a click.
const DRAG_DISTANCE = 4;
// What a browser that scrolls by lines takes for one.
const LINE_HEIGHT = 16;
// A step of a mouse wheel is much more than one of a trackpad.
const MAX_WHEEL_STEP = 30;

// What outlives an update of the notes: where everything is, and what part of it is on the screen.
export type MapLayout = {
  points: Map<string, MapPoint>;
  heat: number;
  // The place of the middle of the map on the screen.
  x: number;
  y: number;
  zoom: number;
  // Until the user moves it, the map is always all in view.
  isMovedByUser: boolean;
};

export function createMapLayout(): MapLayout {
  return {
    points: new Map(),
    heat: 0,
    x: 0,
    y: 0,
    zoom: 1,
    isMovedByUser: false,
  };
}

const createSprings = (
  edges: readonly MapEdge[],
  points: MapLayout["points"],
) => {
  const counts = new Map<string, number>();
  for (const id of edges.flatMap((edge) => [edge.sourceId, edge.targetId]))
    counts.set(id, (counts.get(id) ?? 0) + 1);

  return edges.flatMap(({ type, sourceId, targetId }): MapSpring[] => {
    const source = points.get(sourceId);
    const target = points.get(targetId);
    if (!source || !target) return [];
    const sourceCount = counts.get(sourceId) ?? 1;
    const targetCount = counts.get(targetId) ?? 1;
    return [
      {
        source,
        target,
        length: EDGE_LENGTHS[type],
        strength: 1 / Math.min(sourceCount, targetCount),
        sourceShare: targetCount / (sourceCount + targetCount),
      },
    ];
  });
};

const getTranslate = ({ x, y }: MapPoint) =>
  `${x.toFixed(1)}px ${y.toFixed(1)}px`;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

// Places the nodes and lines that React rendered in `canvas`, and moves them and the canvas as the user drags, scrolls and
// zooms. Not with state: every frame would render the whole map.
export function startMapView({
  surface,
  canvas,
  map: { nodes, edges },
  layout,
}: {
  surface: HTMLElement;
  canvas: HTMLElement;
  map: NoteMap;
  layout: MapLayout;
}) {
  const controller = new AbortController();
  const { signal } = controller;
  const isMotionReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const isFirst = layout.points.size === 0;
  const points = nodes.map(({ id }, index) => {
    const known = layout.points.get(id);
    if (known) return known;
    layout.heat = Math.max(layout.heat, isFirst ? 1 : LOW_HEAT);
    return createStartPoint(index);
  });
  layout.points = new Map(
    points.map((point, index) => [nodes[index]?.id ?? "", point]),
  );
  const springs = createSprings(edges, layout.points);
  // In the order of `nodes` and `edges`.
  const elements = [...canvas.querySelectorAll<HTMLElement>("[data-map-node]")];
  const lines = [...canvas.querySelectorAll("line")];

  const drawCanvas = () => {
    const { x, y, zoom } = layout;
    canvas.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    // In steps: a new value gives every element in the canvas its style again, which took 25 ms with 300 notes.
    const titleZoom = String(
      ZOOM_RATIO ** Math.round(Math.log(zoom) / Math.log(ZOOM_RATIO)),
    );
    if (canvas.style.getPropertyValue("--map-zoom") !== titleZoom)
      canvas.style.setProperty("--map-zoom", titleZoom);
    canvas.toggleAttribute("data-far", zoom < FAR_ZOOM);
  };

  const drawNodes = () => {
    elements.forEach((element, index) => {
      const point = points[index];
      if (point) element.style.translate = getTranslate(point);
    });
    lines.forEach((line, index) => {
      const spring = springs[index];
      if (!spring) return;
      line.setAttribute("x1", spring.source.x.toFixed(1));
      line.setAttribute("y1", spring.source.y.toFixed(1));
      line.setAttribute("x2", spring.target.x.toFixed(1));
      line.setAttribute("y2", spring.target.y.toFixed(1));
    });
  };

  const showAll = () => {
    if (points.length === 0) return;
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const left = Math.min(...xs) - NODE_ROOM.x;
    const right = Math.max(...xs) + NODE_ROOM.x;
    const top = Math.min(...ys) - NODE_ROOM.top;
    const bottom = Math.max(...ys) + NODE_ROOM.bottom;
    const { clientWidth, clientHeight } = surface;
    layout.zoom = clamp(
      Math.min(clientWidth / (right - left), clientHeight / (bottom - top)),
      MIN_ZOOM,
      1,
    );
    layout.x = clientWidth / 2 - ((left + right) / 2) * layout.zoom;
    layout.y = clientHeight / 2 - ((top + bottom) / 2) * layout.zoom;
  };

  const draw = () => {
    if (!layout.isMovedByUser) showAll();
    drawNodes();
    drawCanvas();
  };

  const step = (heatKept: number) => {
    moveMapPoints({ points, springs, heat: layout.heat });
    layout.heat *= heatKept;
  };

  // The nodes come from the middle to their places, then the lines between them show. The browser animates it, without a script or
  // a new style in each frame.
  const unfold = () => {
    elements.forEach((element, index) => {
      const point = points[index];
      if (!point) return;
      element.animate(
        [
          { translate: "0px 0px", opacity: 0 },
          { translate: getTranslate(point), opacity: 1 },
        ],
        { duration: UNFOLD_MS, easing: "cubic-bezier(0.2, 0.9, 0.2, 1)" },
      );
    });
    canvas
      .querySelector("svg")
      ?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], {
        duration: UNFOLD_MS * 1.5,
      });
  };

  let frame = 0;
  let lastStepAt = 0;
  const animate = (time: number) => {
    // By the clock, so it takes as long on every screen, also on one that draws less often than there are steps.
    const steps = Math.floor((time - lastStepAt) / STEP_MS);
    if (steps > 0) lastStepAt = time;
    for (let count = 0; count < Math.min(steps, MAX_STEPS_PER_FRAME); count++)
      if (layout.heat >= MIN_HEAT) step(HEAT_KEPT);
    draw();
    frame = layout.heat >= MIN_HEAT ? requestAnimationFrame(animate) : 0;
  };
  const requestDraw = () => {
    if (frame === 0) frame = requestAnimationFrame(animate);
  };

  const moveCanvas = (x: number, y: number) => {
    layout.isMovedByUser = true;
    layout.x += x;
    layout.y += y;
    drawCanvas();
  };

  // What is at this place of the screen stays there.
  const zoomAt = ({
    clientX,
    clientY,
    factor,
  }: Pick<MouseEvent, "clientX" | "clientY"> & { factor: number }) => {
    const { left, top } = surface.getBoundingClientRect();
    const zoom = clamp(layout.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const ratio = zoom / layout.zoom;
    layout.zoom = zoom;
    moveCanvas(
      (clientX - left - layout.x) * (1 - ratio),
      (clientY - top - layout.y) * (1 - ratio),
    );
  };

  type Position = Pick<PointerEvent, "clientX" | "clientY">;
  const pointers = new Map<number, Position>();
  let start: Position = { clientX: 0, clientY: 0 };
  let dragged: { element: HTMLElement; point: MapPoint } | null = null;
  // Stays after the pointer is let go, for the click that comes next.
  let isDragging = false;

  const findNode = (target: EventTarget | null) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-map-node]")
        : null;
    const point = element && points[elements.indexOf(element)];
    return element && point ? { element, point } : null;
  };

  const releasePointer = ({ pointerId }: PointerEvent) => {
    pointers.delete(pointerId);
    if (dragged) dragged.point.isHeld = false;
    dragged = null;
  };

  const startPointer = (event: PointerEvent) => {
    if (event.button !== 0) return;
    pointers.set(event.pointerId, event);
    // A second finger zooms, whatever the first one is on.
    if (dragged) dragged.point.isHeld = false;
    dragged = pointers.size === 1 ? findNode(event.target) : null;
    isDragging = pointers.size > 1;
    start = event;
  };

  const zoomWithFingers = (event: PointerEvent, previous: Position) => {
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (!other) return;
    const getDistance = ({ clientX, clientY }: Position) =>
      Math.hypot(clientX - other.clientX, clientY - other.clientY) || 1;
    moveCanvas(
      (event.clientX - previous.clientX) / 2,
      (event.clientY - previous.clientY) / 2,
    );
    zoomAt({
      clientX: (event.clientX + other.clientX) / 2,
      clientY: (event.clientY + other.clientY) / 2,
      factor: getDistance(event) / getDistance(previous),
    });
  };

  const movePointer = (event: PointerEvent) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    // Let go where the page did not see it, as over a menu of the browser.
    if (event.buttons === 0) {
      releasePointer(event);
      return;
    }
    if (!isDragging) {
      const distance = Math.hypot(
        event.clientX - start.clientX,
        event.clientY - start.clientY,
      );
      if (distance < DRAG_DISTANCE) return;
      isDragging = true;
      // Only now: a captured pointer clicks on what has captured it, and not on the link.
      (dragged?.element ?? surface).setPointerCapture(event.pointerId);
    }

    const x = event.clientX - previous.clientX;
    const y = event.clientY - previous.clientY;
    pointers.set(event.pointerId, event);
    if (pointers.size > 1) {
      zoomWithFingers(event, previous);
      return;
    }
    if (!dragged) {
      moveCanvas(x, y);
      return;
    }
    // Or the map would move away from under the pointer to stay in view.
    layout.isMovedByUser = true;
    dragged.point.isHeld = true;
    dragged.point.x += x / layout.zoom;
    dragged.point.y += y / layout.zoom;
    if (!isMotionReduced) layout.heat = Math.max(layout.heat, LOW_HEAT);
    requestDraw();
  };

  surface.addEventListener("pointerdown", startPointer, { signal });
  surface.addEventListener("pointermove", movePointer, { signal });
  surface.addEventListener("pointerup", releasePointer, { signal });
  surface.addEventListener("pointercancel", releasePointer, { signal });
  surface.addEventListener(
    "click",
    (event) => {
      // Not a click of the keyboard, which has no `detail`.
      if (!isDragging || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    },
    { signal, capture: true },
  );

  // As in the drawings: a scroll moves the map, and with Cmd or Ctrl it zooms. A pinch on a trackpad is a scroll with Ctrl.
  surface.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_HEIGHT : 1;
      if (event.ctrlKey || event.metaKey) {
        const delta = clamp(
          event.deltaY * unit,
          -MAX_WHEEL_STEP,
          MAX_WHEEL_STEP,
        );
        const { clientX, clientY } = event;
        zoomAt({ clientX, clientY, factor: Math.exp(-delta / 100) });
      } else moveCanvas(-event.deltaX * unit, -event.deltaY * unit);
    },
    { signal, passive: false },
  );

  // A note that gets the focus out of view is brought to the middle.
  surface.addEventListener(
    "focusin",
    ({ target }) => {
      const point = findNode(target)?.point;
      if (!point) return;
      const { clientWidth, clientHeight } = surface;
      const x = layout.x + point.x * layout.zoom;
      const y = layout.y + point.y * layout.zoom;
      if (x < 0 || y < 0 || x > clientWidth || y > clientHeight)
        moveCanvas(clientWidth / 2 - x, clientHeight / 2 - y);
    },
    { signal },
  );

  // The arrows go to the nearest note on that side.
  surface.addEventListener(
    "keydown",
    (event) => {
      const from = findNode(event.target)?.point;
      if (!from || event.altKey || event.ctrlKey || event.metaKey) return;
      const directionX =
        Number(isKey(event, "ArrowRight")) - Number(isKey(event, "ArrowLeft"));
      const directionY =
        Number(isKey(event, "ArrowDown")) - Number(isKey(event, "ArrowUp"));
      if (directionX === 0 && directionY === 0) return;
      event.preventDefault();

      const [nearest] = points
        .flatMap((point, index) => {
          const link = elements[index]?.querySelector("a");
          const x = point.x - from.x;
          const y = point.y - from.y;
          const ahead = x * directionX + y * directionY;
          const aside = Math.abs(x * directionY) + Math.abs(y * directionX);
          // Within 45 degrees of the arrow, so each note is on one side only. A folder has no link.
          return link && ahead > 0 && aside <= ahead
            ? [{ link, distance: ahead + aside }]
            : [];
        })
        .sort((one, other) => one.distance - other.distance);
      nearest?.link.focus({ preventScroll: true });
    },
    { signal },
  );

  const resizeObserver = new ResizeObserver(requestDraw);
  resizeObserver.observe(surface);

  if (isFirst || isMotionReduced)
    while (layout.heat >= MIN_HEAT) step(OPENING_HEAT_KEPT);
  // Before the first paint, which would show every node in one place.
  draw();
  if (isFirst && !isMotionReduced) unfold();
  requestDraw();

  return {
    zoomBy: (factor: number) => {
      const { left, top, width, height } = surface.getBoundingClientRect();
      zoomAt({
        clientX: left + width / 2,
        clientY: top + height / 2,
        factor,
      });
    },
    showAll: () => {
      layout.isMovedByUser = false;
      requestDraw();
    },
    stop: () => {
      controller.abort();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
