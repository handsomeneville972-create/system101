"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

type Vec3 = [number, number, number];

const PHI = (1 + Math.sqrt(5)) / 2;
const RAW_VERTICES: Vec3[] = [
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
];
const LENGTH = Math.sqrt(1 + PHI * PHI);
const SCALE = 88;
const VERTICES = RAW_VERTICES.map(([x, y, z]) => {
  const nx = x / LENGTH;
  const ny = y / LENGTH;
  const nz = z / LENGTH;
  return {
    x: 130 + nx * SCALE,
    y: 130 + ny * SCALE,
    z: nz,
  };
});
const EDGES: [number, number][] = [];
for (let i = 0; i < RAW_VERTICES.length; i++) {
  for (let j = i + 1; j < RAW_VERTICES.length; j++) {
    const [ax, ay, az] = RAW_VERTICES[i];
    const [bx, by, bz] = RAW_VERTICES[j];
    const dx = ax - bx;
    const dy = ay - by;
    const dz = az - bz;
    if (Math.abs(Math.sqrt(dx * dx + dy * dy + dz * dz) - 2) < 0.05) {
      EDGES.push([i, j]);
    }
  }
}

/**
 * Sidebar wireframe polyhedron:
 * theta = t * 3deg/s around its centre; vertex opacity = 0.25 + 0.15 sin(t + index).
 * Pauses when offscreen or the tab is hidden.
 */
export function PolyhedronGeometry() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const groupRef = useRef<SVGGElement | null>(null);
  const vertexRefs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    const group = groupRef.current;
    if (!svg || !group) return;
    const dots = vertexRefs.current;

    const paint = (seconds: number) => {
      group.style.transform = `rotate(${((seconds * 3) % 360).toFixed(3)}deg)`;
      dots.forEach((dot, index) => {
        if (!dot) return;
        const opacity = 0.25 + 0.15 * Math.sin(seconds + index);
        dot.style.opacity = opacity.toFixed(3);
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
      className="legal-polyhedron"
      viewBox="0 0 260 260"
      aria-hidden="true"
      focusable="false"
      data-polyhedron="true"
    >
      <g
        ref={groupRef}
        className="legal-polyhedron-rotor"
        style={{ transformOrigin: "130px 130px" }}
      >
        <circle cx="130" cy="130" r="108" className="legal-wire-faint" />
        <line x1="10" y1="130" x2="250" y2="130" className="legal-wire-faint" />
        <line x1="130" y1="10" x2="130" y2="250" className="legal-wire-faint" />
        {EDGES.map(([a, b], index) => (
          <line
            key={`${a}-${b}`}
            x1={VERTICES[a].x}
            y1={VERTICES[a].y}
            x2={VERTICES[b].x}
            y2={VERTICES[b].y}
            className="legal-wire-edge"
            style={{ opacity: 0.5 + ((index % 5) - 2) * 0.06 }}
          />
        ))}
        {VERTICES.map((vertex, index) => (
          <circle
            key={index}
            ref={(node) => {
              vertexRefs.current[index] = node;
            }}
            cx={vertex.x}
            cy={vertex.y}
            r={1.8}
            className="legal-wire-vertex"
          />
        ))}
      </g>
      <g className="legal-wire-ticks" aria-hidden="true">
        <path d="M8 40 H18 M13 35 V45 M242 40 H252 M247 35 V45" />
        <path d="M8 220 H18 M13 215 V225 M242 220 H252 M247 215 V225" />
        <text x="204" y="22">45°</text>
      </g>
    </svg>
  );
}
