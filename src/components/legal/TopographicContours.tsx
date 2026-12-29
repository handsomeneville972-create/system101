"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

const CX = 130;
const CY = 130;
const RING_COUNT = 7;

type Point = [number, number];

function ringPoints(index: number): Point[] {
  const base = 28 + index * 16;
  const count = 18;
  return Array.from({ length: count }, (_, pointIndex) => {
    const angle = (Math.PI * 2 * pointIndex) / count;
    const wobble =
      1 +
      0.095 * Math.sin(angle * 3 + index * 1.15) +
      0.045 * Math.cos(angle * 5 - index * 0.7);
    return [
      CX + base * wobble * Math.cos(angle),
      CY + base * wobble * Math.sin(angle),
    ];
  });
}

function smoothClosedPath(points: Point[]): string {
  const mid = (a: Point, b: Point): Point => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  const first = mid(points[points.length - 1], points[0]);
  let d = `M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const nextMid = mid(point, points[(index + 1) % points.length]);
    d += ` Q ${point[0].toFixed(2)} ${point[1].toFixed(2)} ${nextMid[0].toFixed(2)} ${nextMid[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

const RINGS = Array.from({ length: RING_COUNT }, (_, index) => ({
  index,
  d: smoothClosedPath(ringPoints(index)),
}));

/**
 * Topographic contour wireframe for the About sidebar and shared legal footer.
 * Each ring scales and breathes subtly; pauses offscreen and when the tab hides.
 */
export function TopographicContours({
  className = "",
}: {
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const ringRefs = useRef<(SVGPathElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rings = ringRefs.current;

    const paint = (seconds: number) => {
      rings.forEach((ring, index) => {
        if (!ring) return;
        const scale = 1 + 0.015 * Math.sin(seconds * 0.5 + index);
        const opacity = 0.16 + 0.06 * Math.sin(seconds + index * 0.7);
        ring.style.transform = `scale(${scale.toFixed(4)})`;
        ring.style.opacity = opacity.toFixed(3);
      });
    };

    if (prefersReducedMotion()) {
      paint(0);
      return;
    }

    let frame = 0;
    let visible = true;
    let hidden = document.hidden;
    const start = performance.now();
    const loop = (now: number) => {
      frame = 0;
      if (!visible || hidden) return;
      paint((now - start) / 1000);
      frame = window.requestAnimationFrame(loop);
    };
    const resume = () => {
      if (frame || !visible || hidden) return;
      frame = window.requestAnimationFrame(loop);
    };
    const pause = () => {
      if (!frame) return;
      window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) pause();
      else resume();
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) resume();
          else pause();
        },
        { threshold: 0.01 },
      );
      observer.observe(svg);
    } else {
      resume();
    }

    document.addEventListener("visibilitychange", onVisibility);
    paint(0);
    resume();

    return () => {
      pause();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className={`legal-topographic-contours${className ? ` ${className}` : ""}`}
      viewBox="0 0 260 260"
      aria-hidden="true"
      focusable="false"
      data-topographic-contours="true"
    >
      <g className="legal-wire-faint">
        <line x1="4" y1={CY} x2="256" y2={CY} />
        <line x1={CX} y1="4" x2={CX} y2="256" />
        <path d="M24 24 H236 V236 H24 Z" />
      </g>
      {RINGS.map((ring) => (
        <path
          key={ring.index}
          ref={(node) => {
            ringRefs.current[ring.index] = node;
          }}
          d={ring.d}
          className="legal-topographic-ring"
          fill="none"
          stroke="currentColor"
          strokeWidth={ring.index === 0 ? "1.15" : "0.95"}
          strokeLinejoin="round"
          style={{ opacity: 0.16 }}
        />
      ))}
      <g className="legal-wire-ticks">
        <path d="M16 38 H28 M22 32 V44 M240 222 H252 M246 216 V228" />
      </g>
    </svg>
  );
}
