"use client";

import type { CSSProperties, ReactNode } from "react";
import { MessageCircle } from "lucide-react";

/** Rounded icon plate used by Rooms panel glyphs (legacy octagon retired). */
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

/** Main room marker (legacy honeycomb glyph retired). */
export function HoneycombGlyph({ size = 18, className = "" }: { size?: number; className?: string }) {
  return <MessageCircle size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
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
