"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

const CX = 110;
const CY = 110;
const OUTER_TICKS = Array.from({ length: 24 }, (_, index) => {
  const angle = (Math.PI / 12) * index;
  const inner = index % 2 === 0 ? 78 : 82;
  const outer = 94;
  return {
    x1: CX + inner * Math.cos(angle),
    y1: CY + inner * Math.sin(angle),
    x2: CX + outer * Math.cos(angle),
    y2: CY + outer * Math.sin(angle),
  };
});
const INNER_TICKS = Array.from({ length: 12 }, (_, index) => {
  const angle = (Math.PI / 6) * index + Math.PI / 12;
  return {
    x1: CX + 36 * Math.cos(angle),
    y1: CY + 36 * Math.sin(angle),
    x2: CX + 58 * Math.cos(angle),
    y2: CY + 58 * Math.sin(angle),
  };
});
const FIXED_TICKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (Math.PI / 4) * index;
  return {
    x1: CX + 96 * Math.cos(angle),
    y1: CY + 96 * Math.sin(angle),
    x2: CX + 104 * Math.cos(angle),
    y2: CY + 104 * Math.sin(angle),
  };
});
const CENTER_OCTAGON = Array.from({ length: 8 }, (_, index) => {
  const angle = (Math.PI / 4) * index - Math.PI / 8;
  return `${(CX + 16 * Math.cos(angle)).toFixed(2)},${(CY + 16 * Math.sin(angle)).toFixed(2)}`;
}).join(" ");

/**
 * Privacy right-rail vault dial:
 * outer ring theta = t * 4deg/s, inner ring theta = -t * 6deg/s,
 * 45 degree ticks fixed; pauses offscreen/hidden.
 */
export function VaultDial() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const outerRef = useRef<SVGGElement | null>(null);
  const innerRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!svg || !outer || !inner) return;

    const paint = (seconds: number) => {
      outer.setAttribute("transform", `rotate(${((seconds * 4) % 360).toFixed(3)} ${CX} ${CY})`);
      inner.setAttribute("transform", `rotate(${((-seconds * 6) % 360).toFixed(3)} ${CX} ${CY})`);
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
      className="legal-vault-dial"
      viewBox="0 0 220 220"
      aria-hidden="true"
      focusable="false"
      data-vault-dial="true"
    >
      <g className="legal-wire-faint">
        <circle cx={CX} cy={CY} r="104" />
        <circle cx={CX} cy={CY} r="66" />
        <circle cx={CX} cy={CY} r="30" />
        <line x1={CX} y1="2" x2={CX} y2="218" />
        <line x1="2" y1={CY} x2="218" y2={CY} />
        <line x1="28" y1="28" x2="192" y2="192" />
        <line x1="192" y1="28" x2="28" y2="192" />
      </g>
      <g ref={outerRef}>
        <circle cx={CX} cy={CY} r="88" className="legal-wire-octagon" fill="none" />
        {OUTER_TICKS.map((tick, index) => (
          <line key={index} {...tick} className="legal-vault-tick" />
        ))}
      </g>
      <g ref={innerRef}>
        <circle cx={CX} cy={CY} r="46" className="legal-wire-octagon-soft" fill="none" />
        {INNER_TICKS.map((tick, index) => (
          <line key={index} {...tick} className="legal-vault-tick-soft" />
        ))}
      </g>
      <g className="legal-wire-ticks">
        {FIXED_TICKS.map((tick, index) => (
          <line key={index} {...tick} />
        ))}
        <text x="168" y="26">45°</text>
        <text x="16" y="202">45°</text>
        <text x="84" y="104">R1</text>
        <text x="122" y="104">R1</text>
        <text x="106" y="84">01</text>
      </g>
      <polygon points={CENTER_OCTAGON} className="legal-wire-octagon-soft" />
      <circle cx={CX} cy={CY} r="2.4" className="legal-wire-vertex" />
    </svg>
  );
}
