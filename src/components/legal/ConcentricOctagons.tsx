"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

const CX = 130;
const CY = 130;

function octagonPoints(radius: number): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    return `${(CX + radius * Math.cos(angle)).toFixed(2)},${(CY + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

const RINGS = [112, 90, 68, 46, 25].map((radius, index) => ({
  radius,
  index,
  points: octagonPoints(radius),
}));

/**
 * Privacy sidebar geometry: concentric octagon rings.
 * theta_i = t * (6 - i * 2) deg/s with alternating sign;
 * opacity = 0.18 + 0.08 * sin(t + i). Pauses offscreen/hidden.
 */
export function ConcentricOctagons() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const ringRefs = useRef<(SVGPolygonElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const rings = ringRefs.current;

    const paint = (seconds: number) => {
      rings.forEach((ring, index) => {
        if (!ring) return;
        const speed = 6 - index * 2;
        const direction = index % 2 === 0 ? 1 : -1;
        const theta = seconds * speed * direction;
        ring.setAttribute("transform", `rotate(${theta.toFixed(3)} ${CX} ${CY})`);
        ring.style.opacity = (0.18 + 0.08 * Math.sin(seconds + index)).toFixed(3);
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
      className="legal-concentric-octagons"
      viewBox="0 0 260 260"
      aria-hidden="true"
      focusable="false"
      data-concentric-octagons="true"
    >
      <g className="legal-wire-faint">
        <line x1="8" y1={CY} x2="252" y2={CY} />
        <line x1={CX} y1="8" x2={CX} y2="252" />
        <line x1="28" y1="28" x2="232" y2="232" />
        <line x1="232" y1="28" x2="28" y2="232" />
        <rect x="18" y="18" width="224" height="224" fill="none" />
      </g>
      {RINGS.map((ring) => (
        <polygon
          key={ring.index}
          ref={(node) => {
            ringRefs.current[ring.index] = node;
          }}
          points={ring.points}
          className={ring.index % 2 === 0 ? "legal-wire-octagon" : "legal-wire-octagon-soft"}
          fill="none"
          strokeWidth={ring.index === 0 ? 1.2 : 1}
          style={{ transformOrigin: `${CX}px ${CY}px` }}
        />
      ))}
      <g className="legal-wire-ticks">
        <path d="M8 40 H18 M13 35 V45 M242 40 H252 M247 35 V45" />
        <text x="196" y="22">45°</text>
      </g>
    </svg>
  );
}
