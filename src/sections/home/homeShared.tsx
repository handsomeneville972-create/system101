"use client";

import type { ReactNode } from "react";
import { Lightbulb, SquarePen } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";

export function BulbIcon({ size = 20 }: { size?: number }) {
  return <Lightbulb size={size} aria-hidden="true" />;
}

export function PostsIcon({ size = 20 }: { size?: number }) {
  return <SquarePen size={size} aria-hidden="true" />;
}

export function OctIcon({
  size = 40,
  children,
  light = false,
  glow = false,
  accent = false,
}: {
  size?: number;
  children: ReactNode;
  light?: boolean;
  glow?: boolean;
  accent?: boolean;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center transition-[width,height] duration-300"
      style={{
        width: size,
        height: size,
        filter: glow ? "drop-shadow(0 0 10px rgba(255,255,255,.55))" : undefined,
      }}
    >
      <span
        className={`oct oct-frame absolute inset-0 ${
          light
            ? "bg-gradient-to-br from-white via-zinc-300 to-zinc-500"
            : "bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800"
        }`}
        style={
          accent
            ? {
                background:
                  "linear-gradient(150deg, var(--accent), var(--surface-3) 145%)",
              }
            : undefined
        }
      />
      <span
        className={`oct absolute ${
          light
            ? "bg-zinc-100 text-zinc-900"
            : accent
              ? "text-[var(--accent)]"
              : "bg-[#17171a] text-zinc-100"
        }`}
        style={{
          inset: 1.5,
          ...(accent
            ? {
                background:
                  "color-mix(in srgb, var(--accent) 20%, var(--surface-2))",
              }
            : {}),
        }}
      />
      <span className="relative z-10 inline-flex">{children}</span>
    </span>
  );
}

export function MenuShell({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <AnchoredMenu label={label} className={className}>
      {children}
    </AnchoredMenu>
  );
}
