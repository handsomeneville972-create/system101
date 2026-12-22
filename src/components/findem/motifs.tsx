import { cn } from "@/lib/cn";

/**
 * Brand motifs: a small honeycomb of tiny octagon tiles that fades out, and a
 * silver spider web for networking and empty states. Both are decorative and
 * hidden from assistive tech.
 */

export function HoneycombFade({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("fm-honeycomb", className)} />;
}

const RING_SCALE = [1, 0.74, 0.48, 0.24, 0];

function octagonPoints(radius: number, cx = 100, cy = 100): string {
  return [0, 1, 2, 3, 4, 5, 6, 7]
    .map((index) => {
      const angle = (Math.PI / 4) * index + Math.PI / 8;
      return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
    })
    .join(" ");
}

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
        <polygon
          key={index}
          points={octagonPoints(92 * scale)}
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
