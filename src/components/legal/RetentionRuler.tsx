"use client";

import { useEffect, useRef, useState } from "react";
import {
  LEGAL_MOTION,
  easeOutExpo,
  prefersReducedMotion,
} from "@/lib/legal/animation";

const START = 54;
const WIDTH = 652;
const TICKS = Array.from({ length: 33 }, (_, index) => ({
  x: START + (WIDTH * index) / 32,
  major: index % 4 === 0,
}));
const STOPS = [
  { x: START + WIDTH * 0.08, label: "ACCOUNT LIFE", note: "active account" },
  { x: START + WIDTH * 0.36, label: "DELETION", note: "active removal" },
  { x: START + WIDTH * 0.67, label: "BACKUPS", note: "up to 30 days" },
  { x: START + WIDTH * 0.94, label: "LEGAL HOLDS", note: "until hold ends" },
];

/**
 * Retention ruler: marker x = start + p * width with easeOutExpo in view, once.
 */
export function RetentionRuler() {
  const figureRef = useRef<HTMLElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    if (prefersReducedMotion()) {
      const frame = window.requestAnimationFrame(() => {
        markerRef.current?.setAttribute(
          "transform",
          `translate(${(START + WIDTH).toFixed(2)} 0)`,
        );
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setStarted(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const marker = markerRef.current;
    if (!marker) return;
    if (prefersReducedMotion()) {
      marker.setAttribute("transform", `translate(${(START + WIDTH).toFixed(2)} 0)`);
      return;
    }
    let frame = 0;
    const duration = LEGAL_MOTION.duration.slow;
    const begin = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / duration);
      const p = easeOutExpo(t);
      const x = START + p * WIDTH;
      marker.setAttribute("transform", `translate(${x.toFixed(2)} 0)`);
      if (t < 1) frame = window.requestAnimationFrame(step);
      else marker.setAttribute("transform", `translate(${(START + WIDTH).toFixed(2)} 0)`);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [started]);

  return (
    <figure ref={figureRef} className="retention-ruler" aria-label="Retention ruler">
      <svg viewBox="0 0 760 96" role="img" aria-labelledby="retention-ruler-caption">
        <defs>
          <pattern id="rr-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeWidth="0.35" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="760" height="96" fill="url(#rr-grid)" className="pv-grid-bg" />

        <line x1={START} y1="58" x2={START + WIDTH} y2="58" className="rr-line" />
        {TICKS.map((tick, index) => (
          <line
            key={index}
            x1={tick.x}
            y1="58"
            x2={tick.x}
            y2={tick.major ? 46 : 51}
            className={tick.major ? "rr-tick rr-tick-major" : "rr-tick"}
          />
        ))}
        {STOPS.map((stop) => (
          <g key={stop.label}>
            <line x1={stop.x} y1="58" x2={stop.x} y2="68" className="rr-stop-tick" />
            <text x={stop.x} y="34" textAnchor="middle" className="pv-mono rr-label">
              {stop.label}
            </text>
            <text x={stop.x} y="45" textAnchor="middle" className="rr-note">
              {stop.note}
            </text>
          </g>
        ))}
        <g ref={markerRef} transform={`translate(${START} 0)`} className="rr-marker">
          <polygon points="0,52 5,58 0,64 -5,58" />
          <line x1="0" y1="64" x2="0" y2="76" />
        </g>
        <text x={START} y="88" className="pv-mono rr-axis">
          ACCOUNT CREATED
        </text>
        <text x={START + WIDTH} y="88" textAnchor="end" className="pv-mono rr-axis">
          TIME / RETENTION HORIZON
        </text>
      </svg>
      <figcaption id="retention-ruler-caption" className="rr-caption">
        Retention stages: active account life, the Settings deletion process,
        backups and recovery copies, and legal holds where required. Exact
        periods vary by data category and applicable law.
      </figcaption>
    </figure>
  );
}
