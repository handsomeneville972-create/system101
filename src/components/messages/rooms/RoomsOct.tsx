"use client";

import type { CSSProperties, ReactNode } from "react";

/** Flat octagonal honeycomb frame used by every Rooms panel glyph. */
export function RoomsOct({
  size,
  children,
  fill = "#17171a",
  ring = "rgba(255,255,255,0.16)",
  className = "",
  style,
}: {
  size: number;
  children: ReactNode;
  fill?: string;
  ring?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`dsr-oct relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        background: ring,
        padding: 1.25,
        ...style,
      }}
      aria-hidden="true"
    >
      <span
        className="dsr-oct flex h-full w-full items-center justify-center overflow-hidden"
        style={{ background: fill }}
      >
        {children}
      </span>
    </span>
  );
}

/** Honeycomb mark for the Main room card. */
export function HoneycombGlyph({ size = 18, className = "" }: { size?: number; className?: string }) {
  const cells = [
    [9, 5.5],
    [15.2, 9.2],
    [15.2, 15.8],
    [9, 19.5],
    [2.8, 15.8],
    [2.8, 9.2],
    [9, 12.5],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {cells.map(([cx, cy], index) => {
        const radius = index === 6 ? 2.7 : 3.2;
        const points = [0, 1, 2, 3, 4, 5]
          .map((n) => {
            const angle = (Math.PI / 3) * n + Math.PI / 6;
            return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
          })
          .join(" ");
        return <polygon key={index} points={points} />;
      })}
    </svg>
  );
}

export function MiniAvatar({
  src,
  name,
  size = 19,
}: {
  src?: string | null;
  name: string;
  size?: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "M";
  return (
    <span
      className="dsr-mini-avatar relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#27272b] font-bold text-white ring-1 ring-black"
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.38)) }}
      title={name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
      ) : (
        initials
      )}
    </span>
  );
}
