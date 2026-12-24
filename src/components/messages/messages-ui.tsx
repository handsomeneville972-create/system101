"use client";

import { useId, useState, type ReactNode } from "react";
import { chatInitials } from "@/lib/chat";
import { cn } from "@/lib/cn";

/** Octagonal photo frame with the silver-gradient rim from the reference. */
export function OctAvatar({
  src,
  name,
  size = 44,
  badge = false,
  className,
}: {
  src?: string | null;
  name: string;
  size?: number;
  badge?: boolean;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && src !== failedSrc;
  const badgeBox = Math.max(13, Math.round(size * 0.36));
  const badgeWeb = Math.max(8, badgeBox - 4);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center align-middle",
        className
      )}
      style={{ width: size, height: size }}
    >
      <span className="oct absolute inset-0 bg-gradient-to-br from-zinc-200 via-zinc-500 to-zinc-700" />
      {showImage ? (
        // Signed Supabase URLs and local /messages assets are not a fit for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src ?? undefined}
          alt={name}
          draggable={false}
          onError={() => setFailedSrc(src ?? null)}
          className="oct absolute object-cover object-center"
          style={{ inset: 1.5, width: size - 3, height: size - 3 }}
        />
      ) : (
        <span
          className="oct absolute flex items-center justify-center bg-[#1e1e22] font-extrabold text-white"
          style={{ inset: 1.5, fontSize: Math.max(11, size * 0.34) }}
          aria-label={name}
        >
          {chatInitials(name)}
        </span>
      )}
      {badge ? (
        <span
          className="absolute rounded-full bg-black ring-1 ring-black"
          style={{
            right: -3,
            bottom: -3,
            width: badgeBox,
            height: badgeBox,
            padding: 2,
          }}
          aria-hidden="true"
        >
          <OnlineWeb size={badgeWeb} />
        </span>
      ) : null}
    </span>
  );
}

/** White web glyph on a black dot: the only presence marker in Messages. */
export function OnlineWeb({ size = 13 }: { size?: number }) {
  const spokes = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
  const pt = (radius: number, angle: number) =>
    `${50 + radius * Math.cos(angle)},${50 + radius * Math.sin(angle)}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="online-web inline-block shrink-0 text-white"
      aria-hidden="true"
    >
      {[44, 28, 14].map((radius) => (
        <polygon
          key={radius}
          points={spokes.map((angle) => pt(radius, angle)).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
        />
      ))}
      {spokes.map((angle, index) => (
        <line
          key={index}
          x1="50"
          y1="50"
          x2={50 + 44 * Math.cos(angle)}
          y2={50 + 44 * Math.sin(angle)}
          stroke="currentColor"
          strokeWidth="6"
        />
      ))}
      <circle cx="50" cy="50" r="9" fill="currentColor" />
    </svg>
  );
}

export function WebGraphic({
  size = 120,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const rings = [46, 34, 22, 11];
  const spokes = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
  const pt = (radius: number, angle: number) =>
    `${50 + radius * Math.cos(angle)},${50 + radius * Math.sin(angle)}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      {rings.map((radius) => (
        <polygon
          key={radius}
          points={spokes.map((angle) => pt(radius, angle)).join(" ")}
          fill="none"
          stroke="rgba(232,232,238,.92)"
          strokeWidth="1.2"
        />
      ))}
      {spokes.map((angle, index) => (
        <line
          key={index}
          x1="50"
          y1="50"
          x2={50 + 46 * Math.cos(angle)}
          y2={50 + 46 * Math.sin(angle)}
          stroke="rgba(232,232,238,.82)"
          strokeWidth="1.05"
        />
      ))}
      {spokes.map((angle, index) => (
        <circle
          key={`n${index}`}
          cx={50 + 34 * Math.cos(angle)}
          cy={50 + 34 * Math.sin(angle)}
          r="1.9"
          fill="#f4f4f6"
          opacity={index % 2 ? 0.9 : 0.45}
        />
      ))}
      <circle cx="50" cy="50" r="2.7" fill="#f4f4f6" />
    </svg>
  );
}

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
        "honeycomb pointer-events-none absolute text-[rgba(232,232,238,0.14)]",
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

/** Light bulb glyph for the "Create Suggy" composer button. */
export function BulbIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M9.5 18.5h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2H9.7c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" />
      <path
        d="M12 6.2v5.6M9.2 7.6l5.6 3.2M14.8 7.6l-5.6 3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
      <path
        d="M10.2 7.4h3.6M9.6 9.2h4.8M10.4 11h3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
    </svg>
  );
}

export function MessagesMenuItem({
  label,
  icon,
  onClick,
  danger = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition hover:bg-[var(--surface-3)] lg:min-h-[40px]",
        danger ? "text-red-400" : "text-zinc-100"
      )}
    >
      <span className={cn("shrink-0", danger ? "text-red-400" : "text-[var(--silver)]")}>
        {icon}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </button>
  );
}
