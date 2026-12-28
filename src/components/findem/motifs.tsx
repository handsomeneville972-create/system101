import { cn } from "@/lib/cn";

/**
 * Legacy honeycomb fade retired; decorative honeycomb/octagon tiles are no
 * longer rendered. SpiderWeb keeps a circular web (no octagon polygons).
 */
export function HoneycombFade({ className }: { className?: string }) {
  void className;
  return null;
}

const RING_SCALE = [1, 0.74, 0.48, 0.24];

export function SpiderWeb({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
      className={cn("fm-web", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    >
      {RING_SCALE.map((scale, index) => (
        <circle
          key={index}
          cx="100"
          cy="100"
          r={(92 * scale).toFixed(1)}
          opacity={index === 0 ? 0.85 : 0.55}
        />
      ))}
      {Array.from({ length: 8 }).map((_, index) => {
        const angle = (Math.PI / 4) * index + Math.PI / 8;
        return (
          <line
            key={index}
            x1="100"
            y1="100"
            x2={(100 + 92 * Math.cos(angle)).toFixed(1)}
            y2={(100 + 92 * Math.sin(angle)).toFixed(1)}
            opacity="0.7"
          />
        );
      })}
    </svg>
  );
}
