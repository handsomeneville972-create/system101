import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Octagon icon frame from the De'System Home design.
 *
 * Two clipped layers paint the silver frame and the charcoal plate. The icon
 * itself sits outside the clipped stack, so it stays crisp and upright while
 * `.oct-frame` turns the frame on hover (use inside `.spin-hover`).
 */
export function OctIcon({
  size = 40,
  children,
  light = false,
  glow = false,
  accent = false,
  className,
}: {
  size?: number;
  children: ReactNode;
  /** White/silver frame with a light plate, for an active row. */
  light?: boolean;
  /** Drop shadow ring around the frame. */
  glow?: boolean;
  /** Accent-tinted plate and icon, for the active rail tile. */
  accent?: boolean;
  className?: string;
}) {
  const style: CSSProperties = {
    width: size,
    height: size,
    filter: glow ? "drop-shadow(0 0 10px rgba(255,255,255,.55))" : undefined,
  };

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center transition-[width,height] duration-300",
        className,
      )}
      style={style}
      aria-hidden="true"
    >
      <span
        className={cn(
          "oct oct-frame absolute inset-0",
          light
            ? "bg-gradient-to-br from-white via-zinc-300 to-zinc-500"
            : "bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800",
        )}
        style={
          accent ? { background: "linear-gradient(150deg, var(--accent), var(--surface-3) 145%)" } : undefined
        }
      />
      <span
        className={cn(
          "oct absolute",
          light ? "bg-zinc-100 text-zinc-900" : accent ? "text-[var(--accent)]" : "bg-[#17171a] text-zinc-100",
        )}
        style={{
          inset: 1.5,
          ...(accent ? { background: "color-mix(in srgb, var(--accent) 20%, var(--surface-2))" } : {}),
        }}
      />
      <span className="relative z-10 inline-flex">{children}</span>
    </span>
  );
}
