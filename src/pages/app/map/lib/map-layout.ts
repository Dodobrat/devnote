// Where a node of the map is, and how fast it moves.
export type MapPoint = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  // Dragged: it stays under the pointer.
  isHeld: boolean;
};

// A line between two points, which pulls them to its length.
export type MapSpring = {
  source: MapPoint;
  target: MapPoint;
  length: number;
  strength: number;
  // How much of the pull moves the source. A point with many lines moves less than one with few.
  sourceShare: number;
};

const REPULSION = 600;
const PULL_TO_CENTER = 0.09;
const SPEED_KEPT = 0.6;
// The room a node takes with its title. Nodes that are closer push each other away.
const ROOM = { width: 140, height: 88 } as const;

const START_DISTANCE = 40;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// The nodes start on a spiral, in their order. Not at random: the same notes give the same map each time.
export function createStartPoint(index: number): MapPoint {
  const distance = START_DISTANCE * Math.sqrt(index + 0.5);
  const angle = index * GOLDEN_ANGLE;
  return {
    x: distance * Math.cos(angle),
    y: distance * Math.sin(angle),
    speedX: 0,
    speedY: 0,
    isHeld: false,
  };
}

// Moves every point one step. With `heat` from 1 to 0 the steps get smaller, until the map stands still.
export function moveMapPoints({
  points,
  springs,
  heat,
}: {
  points: readonly MapPoint[];
  springs: readonly MapSpring[];
  heat: number;
}) {
  for (const { source, target, length, strength, sourceShare } of springs) {
    const x = target.x - source.x;
    const y = target.y - source.y;
    const distance = Math.hypot(x, y) || 1;
    const pull = ((distance - length) / distance) * strength * heat;
    source.speedX += x * pull * sourceShare;
    source.speedY += y * pull * sourceShare;
    target.speedX -= x * pull * (1 - sourceShare);
    target.speedY -= y * pull * (1 - sourceShare);
  }

  points.forEach((point, index) => {
    point.speedX -= point.x * PULL_TO_CENTER * heat;
    point.speedY -= point.y * PULL_TO_CENTER * heat;

    for (let otherIndex = index + 1; otherIndex < points.length; otherIndex++) {
      const other = points[otherIndex];
      if (!other) continue;
      const x = other.x - point.x;
      const y = other.y - point.y;
      // Not less than 1: two points in one place would fly apart.
      const push = (REPULSION * heat) / Math.max(x * x + y * y, 1);
      let pushX = x * push;
      let pushY = y * push;

      const overlapX = 1 - Math.abs(x) / ROOM.width;
      const overlapY = 1 - Math.abs(y) / ROOM.height;
      if (overlapX > 0 && overlapY > 0) {
        // The short way out.
        if (overlapX < overlapY)
          pushX += Math.sign(x || 1) * overlapX * ROOM.width * 0.25;
        else pushY += Math.sign(y || 1) * overlapY * ROOM.height * 0.25;
      }
      point.speedX -= pushX;
      point.speedY -= pushY;
      other.speedX += pushX;
      other.speedY += pushY;
    }
  });

  for (const point of points) {
    point.speedX *= SPEED_KEPT;
    point.speedY *= SPEED_KEPT;
    if (point.isHeld) continue;
    point.x += point.speedX;
    point.y += point.speedY;
  }
}
