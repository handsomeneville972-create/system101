"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

function hexPoints(cx: number, cy: number, radius: number): string {
  const halfWidth = (Math.sqrt(3) * radius) / 2;
  return [
    [cx, cy - radius],
    [cx + halfWidth, cy - radius / 2],
    [cx + halfWidth, cy + radius / 2],
    [cx, cy + radius],
    [cx - halfWidth, cy + radius / 2],
    [cx - halfWidth, cy - radius / 2],
  ]
    .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
}

/** Pointy-top hexagonal honeycomb drawn as one continuous tiling. */
export function Honeycomb({
  className = "",
  cell = 34,
}: {
  className?: string;
  cell?: number;
}) {
  const rawId = useId();
  const patternId = `honey-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const width = Math.sqrt(3) * cell;
  const tileHeight = 3 * cell;
  const polygons = [
    { key: "row0", cx: width / 2, cy: cell },
    { key: "row1-left", cx: 0, cy: 2.5 * cell },
    { key: "row1-right", cx: width, cy: 2.5 * cell },
    { key: "row1-wrap-left", cx: 0, cy: -0.5 * cell },
    { key: "row1-wrap-right", cx: width, cy: -0.5 * cell },
  ];
  return (
    <svg
      className={cn(
        "honeycomb pointer-events-none absolute h-[222px] w-[215px] text-[rgba(232,232,238,0.14)]",
        className
      )}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width={width}
          height={tileHeight}
          patternUnits="userSpaceOnUse"
        >
          <g fill="none" stroke="currentColor" strokeWidth="1">
            {polygons.map((item) => (
              <polygon
                key={item.key}
                points={hexPoints(item.cx, item.cy, cell - 0.5)}
              />
            ))}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
