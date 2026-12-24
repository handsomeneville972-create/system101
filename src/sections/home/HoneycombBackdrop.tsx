/**
 * Smaller-cell flat-top honeycomb background treatment for Home.
 *
 * Geometry matches the 1600x1000 reference: 140px corner-to-corner width,
 * ~121px height, 2px #303037 outlines, no fill. Every cluster is made of whole
 * hex cells so its exposed edges step along hexagon edges.
 */
const SIDE = 70; // hex side; corner-to-corner width = 140
const WIDTH = SIDE * 2;
const HEIGHT = Math.sqrt(3) * SIDE; // ≈ 121.24
const DX = 1.5 * SIDE; // 105
const STROKE = "#303037";
const STROKE_WIDTH = 2;

function hexPoints(cx: number, top: number): string {
  const quarter = WIDTH / 4; // 35
  const cy = top + HEIGHT / 2;
  return [
    [cx - quarter, top],
    [cx + quarter, top],
    [cx + WIDTH / 2, cy],
    [cx + quarter, top + HEIGHT],
    [cx - quarter, top + HEIGHT],
    [cx - WIDTH / 2, cy],
  ]
    .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
}

type Cell = { col: number; row: number; top: number; cx: number };

function leftCells(startRow: number): Cell[] {
  const cells: Cell[] = [];
  for (let col = 0; col <= 12; col += 1) {
    for (let localRow = 0; localRow <= 7; localRow += 1) {
      const row = startRow + localRow;
      const top =
        (row - startRow) * HEIGHT + (col % 2 === 1 ? HEIGHT / 2 : 0);
      cells.push({ col, row, top, cx: 35 + DX * col });
    }
  }
  return cells;
}

const SLIM_ROWS = 4;
const EXPANDED_ROWS = 5;
const LEFT_ZONE_HEIGHT = {
  slim: 515, // starts at y≈485 on a 1000px viewport
  expanded: 394, // starts at y≈606 on a 1000px viewport
  drawer: 300,
};
const slimCells = leftCells(SLIM_ROWS);
const expandedCells = leftCells(EXPANDED_ROWS);

const RIGHT_ZONE_WIDTH = 430;
// Right-hand grid is anchored to the viewport right edge. k=0 sits just past
// the right edge (center +10px), k=1 at right-95, and so on.
const rightTopCells: Cell[] = [];
for (const { k, rows } of [
  { k: 0, rows: [0, 1] },
  { k: 1, rows: [0, 1, 2] },
  { k: 2, rows: [0, 1, 2] },
  { k: 3, rows: [1, 2] },
]) {
  for (const row of rows) {
    const top = (row + (k % 2 === 0 ? 0.5 : 0)) * HEIGHT;
    rightTopCells.push({
      col: k,
      row,
      top,
      cx: RIGHT_ZONE_WIDTH + 10 - DX * k,
    });
  }
}

const BOTTOM_OFFSET = 700; // bottom 300px zone on a 1000px viewport
const rightBottomCells: Cell[] = [];
for (const { k, rows } of [
  { k: 0, rows: [6, 7] },
  { k: 1, rows: [6, 7, 8] },
  { k: 2, rows: [6, 7] },
  { k: 3, rows: [6, 7] },
]) {
  for (const row of rows) {
    const top =
      (row + (k % 2 === 0 ? 0.5 : 0)) * HEIGHT - BOTTOM_OFFSET;
    rightBottomCells.push({
      col: k,
      row,
      top,
      cx: RIGHT_ZONE_WIDTH + 10 - DX * k,
    });
  }
}

function CellPolygons({ cells }: { cells: Cell[] }) {
  return (
    <g fill="none" stroke={STROKE} strokeWidth={STROKE_WIDTH}>
      {cells.map((cell) => (
        <polygon
          key={`${cell.col}-${cell.row}`}
          points={hexPoints(cell.cx, cell.top)}
        />
      ))}
    </g>
  );
}

export type HoneycombZone =
  | "sidebar-expanded"
  | "rail-slim"
  | "drawer"
  | "rail-corners";

export function HoneycombBackdrop({
  zone,
  clipRight,
  className = "",
}: {
  zone: HoneycombZone;
  /** Right clipping edge of the left cluster, in viewport pixels. */
  clipRight?: number;
  className?: string;
}) {
  if (zone === "rail-corners") {
    return (
      <div
        aria-hidden="true"
        className={`home-honey pointer-events-none absolute inset-y-0 right-0 z-[1] hidden w-[430px] overflow-hidden lg:block ${className}`}
      >
        <svg
          className="absolute right-0 top-0"
          width={RIGHT_ZONE_WIDTH}
          height={430}
          viewBox={`0 0 ${RIGHT_ZONE_WIDTH} 430`}
          aria-hidden="true"
        >
          <CellPolygons cells={rightTopCells} />
        </svg>
        <svg
          className="absolute bottom-0 right-0"
          width={RIGHT_ZONE_WIDTH}
          height={300}
          viewBox={`0 0 ${RIGHT_ZONE_WIDTH} 300`}
          aria-hidden="true"
        >
          <CellPolygons cells={rightBottomCells} />
        </svg>
      </div>
    );
  }

  if (zone === "drawer") {
    return (
      <div
        aria-hidden="true"
        className={`home-honey pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[300px] overflow-hidden ${className}`}
      >
        <svg
          className="absolute left-0 top-0"
          width="1400"
          height="1000"
          viewBox="0 0 1400 1000"
          aria-hidden="true"
        >
          <CellPolygons cells={expandedCells} />
        </svg>
      </div>
    );
  }

  const expanded = zone === "sidebar-expanded";
  const width = clipRight ?? 0;
  if (width <= 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`home-honey pointer-events-none absolute bottom-0 left-0 z-[1] hidden overflow-hidden md:block ${className}`}
      style={{
        width,
        height: expanded ? LEFT_ZONE_HEIGHT.expanded : LEFT_ZONE_HEIGHT.slim,
      }}
    >
      <svg
        className="absolute left-0 top-0"
        width="1400"
        height="1000"
        viewBox="0 0 1400 1000"
        aria-hidden="true"
      >
        <CellPolygons cells={expanded ? expandedCells : slimCells} />
      </svg>
    </div>
  );
}
