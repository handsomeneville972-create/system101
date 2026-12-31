"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Ascending staircase wireframe used by the Help sidebar and the shared
 * legal footer. Steps draw upward when the shape enters view, step k with a
 * delay of k * 30ms, then stay static. Reduced motion shows it complete.
 */
export function HelpStaircase({
  variant = "sidebar",
  className = "",
}: {
  variant?: "sidebar" | "footer";
  className?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const steps = Array.from({ length: 9 }, (_, index) => {
    const x = 30 + index * 22;
    const y = 226 - index * 18;
    return {
      index,
      tread: `M${x} ${y + 18} L${x} ${y} L${x + 22} ${y}`,
    };
  });

  const rail = "M24 246 L24 224 L222 52 L222 30 L246 30";
  const railPoints: [number, number][] = [
    [30, 208],
    [96, 154],
    [162, 100],
    [222, 52],
  ];

  return (
    <svg
      ref={ref}
      viewBox="0 0 250 270"
      className={`help-staircase help-staircase--${variant}${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      preserveAspectRatio="xMinYMax meet"
      aria-hidden="true"
    >
      {/* construction guides */}
      <g className="help-stair-guide" fill="none" stroke="#333333" strokeWidth="0.8">
        <line x1="8" y1="246" x2="242" y2="246" strokeDasharray="3 5" />
        <line x1="24" y1="30" x2="24" y2="262" strokeDasharray="3 5" />
        <circle cx="24" cy="246" r="5" />
      </g>

      {/* handrail */}
      <path
        d={rail}
        className="help-stair-rail"
        fill="none"
        stroke="#8A8A8A"
        strokeWidth="1"
        pathLength={1}
      />

      {/* handrail posts */}
      <g stroke="#5F5F5F" strokeWidth="0.8">
        {railPoints.map(([x, y]) => (
          <line key={`${x}-${y}`} x1={x} y1={y} x2={x} y2={y + 18} />
        ))}
      </g>

      {/* steps: k bottom to top, delay k * 30ms */}
      <g fill="none" stroke="#C9C9C9" strokeWidth="1.1">
        {steps.map((step) => (
          <path
            key={step.index}
            d={step.tread}
            className="help-stair-step"
            pathLength={1}
            style={{ transitionDelay: `${step.index * 30}ms` }}
          />
        ))}
      </g>
    </svg>
  );
}
