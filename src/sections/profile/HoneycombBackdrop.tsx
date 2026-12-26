/**
 * Sidebar-only honeycomb treatment for Profile.
 *
 * Geometry measured from the two 1600x1000 profile references:
 * - flat-top cells 140px wide x 121px high (side ~70), 2px #34343e outlines,
 *   no fill; grid anchored at x = 35 + 105 * column.
 * - Expanded sidebar: three columns whose tops step up to the right
 *   (col0 +121px, col1 +60.5px, col2 0), one cluster bottom-anchored 446px
 *   high (top edge at y~554 on a 1000px viewport), clipped at the sidebar
 *   right edge.
 * - Slim rail: two columns (col0 +60.5px, col1 0), bottom-anchored 385px high
 *   (top edge at y~615 on a 1000px viewport), clipped before the middle column.
 * - Drawer: the expanded cluster bottom-anchored in the drawer's lower area.
 *
 * There is deliberately no right-hand cluster or right gutter pattern.
 */
const WIDTH = 140;
const HEIGHT = 121;
const HALF = HEIGHT / 2; // 60.5
const DX = 105;
const STROKE = "#34343e";
const STROKE_WIDTH = 2;

function hexPoints(cx: number, top: number): string {
  const quarter = WIDTH / 4; // 35
  const cy = top + HALF;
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

type Cell = { col: number; row: number; cx: number; top: number };

function cellsFor(
  columns: number[],
  startTop: (col: number) => number,
  zoneHeight: number
): Cell[] {
  const cells: Cell[] = [];
  for (const col of columns) {
    const cx = 35 + DX * col;
    for (let row = 0; row < 12; row += 1) {
      const top = startTop(col) + row * HEIGHT;
      if (top >= zoneHeight) break;
      cells.push({ col, row, cx, top });
    }
  }
  return cells;
}

const EXPANDED_HEIGHT = 446; // y~554..1000 at 1000px viewport
const SLIM_HEIGHT = 385; // y~615..1000 at 1000px viewport
const DRAWER_HEIGHT = 300;

// Expanded: col2 starts at the top, col1 half a cell lower, col0 one cell lower.
const expandedCells = cellsFor(
  [0, 1, 2],
  (col) => (2 - col) * HALF,
  EXPANDED_HEIGHT
);
// Slim: col1 starts at the top, col0 half a cell lower. No third column.
const slimCells = cellsFor(
  [0, 1],
  (col) => (1 - col) * HALF,
  SLIM_HEIGHT
);
// Drawer: expanded cluster shape clipped to the lower drawer area.
const drawerCells = cellsFor(
  [0, 1, 2],
  (col) => (2 - col) * HALF,
  DRAWER_HEIGHT
);

function HoneycombSvg({
  cells,
  width,
  height,
}: {
  cells: Cell[];
  width: number;
  height: number;
}) {
  return (
    <svg
      className="absolute left-0 top-0"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      {cells.map((cell) => (
        <polygon
          key={`${cell.col}-${cell.row}`}
          points={hexPoints(cell.cx, cell.top)}
          fill="none"
          stroke={STROKE}
          strokeWidth={STROKE_WIDTH}
        />
      ))}
    </svg>
  );
}

export type ProfileHoneycombVariant = "expanded" | "slim" | "drawer";

export default function HoneycombBackdrop({
  variant,
  clipRight,
  className = "",
}: {
  variant: ProfileHoneycombVariant;
  /** Right clip edge in viewport pixels (desktop sidebar / slim rail modes). */
  clipRight?: number;
  className?: string;
}) {
  if (variant === "drawer") {
    return (
      <div
        aria-hidden="true"
        className={`profile-honey pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden ${className}`}
        style={{ height: DRAWER_HEIGHT }}
      >
        <HoneycombSvg cells={drawerCells} width={420} height={DRAWER_HEIGHT} />
      </div>
    );
  }

  const width = clipRight ?? 0;
  if (width <= 0) return null;
  const expanded = variant === "expanded";
  const height = expanded ? EXPANDED_HEIGHT : SLIM_HEIGHT;

  return (
    <div
      aria-hidden="true"
      className={`profile-honey pointer-events-none absolute bottom-0 left-0 z-[1] hidden overflow-hidden lg:block ${className}`}
      style={{ width, height }}
    >
      <HoneycombSvg
        cells={expanded ? expandedCells : slimCells}
        width={width}
        height={height}
      />
    </div>
  );
}
