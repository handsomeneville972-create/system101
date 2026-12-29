"use client";

import { useEffect, useRef } from "react";
import { LEGAL_MOTION, prefersReducedMotion } from "@/lib/legal/animation";

const COLS = 7;
const ROWS = 5;
const R = 16;
const W = Math.sqrt(3) * R;
const H = R * 1.5;
const CELLS = Array.from({ length: ROWS * COLS }, (_, index) => {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const cx = 20 + col * W + (row % 2 === 1 ? W / 2 : 0);
  const cy = 18 + row * H;
  const points = Array.from({ length: 6 }, (_, vertex) => {
    const angle = (Math.PI / 3) * vertex - Math.PI / 2;
    return `${(cx + R * 0.86 * Math.cos(angle)).toFixed(2)},${(cy + R * 0.86 * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
  return { x: col, y: row, points };
});

/**
 * Honeycomb cells at the bottom of the legal sidebar.
 * opacity = 0.04 + 0.03 * sin(t + 0.6x + 0.6y); paused offscreen and when hidden.
 */
export function HoneycombField() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const cellRefs = useRef<(SVGPolygonElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const cells = cellRefs.current;
    const { baseOpacity, amplitude, phaseStep } = LEGAL_MOTION.honeycomb;
    let frame = 0;
    let visible = true;
    let hidden = document.hidden;
    let start = performance.now();

    const paint = (seconds: number) => {
      cells.forEach((cell, index) => {
        if (!cell) return;
        const { x, y } = CELLS[index];
        const opacity =
          baseOpacity + amplitude * Math.sin(seconds + phaseStep * x + phaseStep * y);
        cell.style.opacity = opacity.toFixed(3);
      });
    };

    if (prefersReducedMotion()) {
      paint(0);
      return;
    }

    const tick = (now: number) => {
      frame = 0;
      if (!visible || hidden) return;
      paint((now - start) / 1000);
      frame = window.requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (frame || !visible || hidden) return;
      start = performance.now() - 400;
      frame = window.requestAnimationFrame(tick);
    };
    const stopLoop = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) stopLoop();
      else startLoop();
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 },
      );
      observer.observe(svg);
    } else {
      startLoop();
    }

    document.addEventListener("visibilitychange", onVisibility);
    paint(0);
    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="legal-honeycomb"
      viewBox="0 0 250 128"
      aria-hidden="true"
      focusable="false"
      data-honeycomb="true"
    >
      {CELLS.map((cell, index) => (
        <polygon
          key={index}
          ref={(node) => {
            cellRefs.current[index] = node;
          }}
          points={cell.points}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          style={{ opacity: LEGAL_MOTION.honeycomb.baseOpacity }}
        />
      ))}
    </svg>
  );
}
