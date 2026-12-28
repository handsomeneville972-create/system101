import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Shared icon wrapper. Icons are rendered as plain line glyphs without a
 * decorative frame; the octagon is reserved for member avatars.
 */
export function OctIcon({
  size = 26,
  children,
  className,
}: {
  size?: number;
  children: ReactNode;
  /** Legacy props retained for call compatibility; no frame is drawn. */
  light?: boolean;
  glow?: boolean;
  accent?: boolean;
  className?: string;
}) {
  const style: CSSProperties = {
    width: size,
    height: size,
  };

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        className,
      )}
      style={style}
      aria-hidden="true"
    >
      <span className="relative inline-flex items-center justify-center">
        {children}
      </span>
    </span>
  );
}