"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

function octagonPoints(cx: number, cy: number, radius: number): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

const CX = 110;
const CY = 110;
const OUTER = octagonPoints(CX, CY, 78);
const INNER = octagonPoints(CX, CY, 48);
const MID = octagonPoints(CX, CY, 63);
const TICKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (Math.PI / 4) * index;
  const r1 = 86;
  const r2 = 96;
  return {
    x1: CX + r1 * Math.cos(angle),
    y1: CY + r1 * Math.sin(angle),
    x2: CX + r2 * Math.cos(angle),
    y2: CY + r2 * Math.sin(angle),
  };
});

/**
 * Octagon construction geometry:
 * outer theta = t * 6deg/s, inner theta = -t * 4deg/s, 45 degree ticks fixed.
 * Pauses when offscreen or hidden; static under reduced motion.
 */
export function OctagonConstruction() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const outerRef = useRef<SVGGElement | null>(null);
  const innerRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!svg || !outer || !inner) return;

    const paint = (seconds: number) => {
      outer.style.transform = `rotate(${((seconds * 6) % 360).toFixed(3)}deg)`;
      inner.style.transform = `rotate(${((-seconds * 4) % 360).toFixed(3)}deg)`;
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
      className="legal-octagon-construction"
      viewBox="0 0 220 220"
      aria-hidden="true"
      focusable="false"
      data-octagon-construction="true"
    >
      <g className="legal-wire-faint">
        <circle cx={CX} cy={CY} r="94" />
        <circle cx={CX} cy={CY} r="64" />
        <circle cx={CX} cy={CY} r="30" />
        <line x1={CX} y1="4" x2={CX} y2="216" />
        <line x1="4" y1={CY} x2="216" y2={CY} />
        <line x1="28" y1="28" x2="192" y2="192" />
        <line x1="192" y1="28" x2="28" y2="192" />
      </g>
      <g ref={outerRef} style={{ transformOrigin: "110px 110px" }}>
        <polygon points={OUTER} className="legal-wire-octagon" />
        <polygon points={MID} className="legal-wire-faint" />
      </g>
      <g ref={innerRef} style={{ transformOrigin: "110px 110px" }}>
        <polygon points={INNER} className="legal-wire-octagon-soft" />
      </g>
      <g className="legal-wire-ticks">
        {TICKS.map((tick, index) => (
          <line key={index} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />
        ))}
        <text x="174" y="26">45°</text>
        <text x="16" y="198">45°</text>
        <text x="115" y="53">R</text>
        <text x="128" y="53">111</text>
      </g>
      <circle cx={CX} cy={CY} r="2.2" className="legal-wire-vertex" />
    </svg>
  );
}
