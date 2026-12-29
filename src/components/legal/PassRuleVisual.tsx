"use client";

import { useEffect, useRef, useState } from "react";
import {
  LEGAL_MOTION,
  easeOutExpo,
  prefersReducedMotion,
} from "@/lib/legal/animation";

/**
 * 80% pass rule visual: bar fills 0 -> 80% with easeOutExpo, number counts
 * with it, in view once only. Reduced motion jumps straight to 80%.
 */
export function PassRuleVisual() {
  const figureRef = useRef<HTMLElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const numberRef = useRef<HTMLSpanElement | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    if (prefersReducedMotion()) {
      if (fillRef.current) fillRef.current.style.transform = "scaleX(0.8)";
      if (numberRef.current) numberRef.current.textContent = "80";
      return;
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
    const fill = fillRef.current;
    const number = numberRef.current;
    if (!fill || !number) return;

    if (prefersReducedMotion()) {
      fill.style.transform = "scaleX(0.8)";
      number.textContent = "80";
      return;
    }

    let frame = 0;
    const duration = LEGAL_MOTION.duration.reveal;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutExpo(t);
      fill.style.transform = `scaleX(${(0.8 * eased).toFixed(5)})`;
      number.textContent = String(Math.round(80 * eased));
      if (t < 1) frame = window.requestAnimationFrame(step);
      else {
        fill.style.transform = "scaleX(0.8)";
        number.textContent = "80";
      }
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [started]);

  return (
    <figure
      ref={figureRef}
      className="legal-pass-visual"
      aria-label="80% of votes to pass"
    >
      <div className="legal-pass-header">
        <span className="legal-pass-count" aria-hidden="true">
          <span ref={numberRef}>0</span>
          <span className="legal-pass-percent">%</span>
        </span>
        <figcaption className="legal-pass-label">80% of votes to pass</figcaption>
      </div>
      <div
        className="legal-pass-track"
        role="img"
        aria-label="Pass threshold visual: 80 percent"
      >
        <div className="legal-pass-fill" ref={fillRef} />
        <span className="legal-pass-marker" aria-hidden="true" />
      </div>
      <p className="legal-pass-note">
        At least one cast vote is required. Once 80% of cast votes are yes, the
        Signal passes and enters the Signals showcase.
      </p>
    </figure>
  );
}
